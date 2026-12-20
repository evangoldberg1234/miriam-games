/* Procedural high-res PBR textures, atmospheric sky shader, PMREM reflections, water shader & filmic post-processing.
 * Zero external URLs or network calls — everything is synthesized locally on offscreen canvases & WebGL shaders. */
import * as THREE from '../vendor/three.module.min.js';

const pbrTexCache = new Map();
const envCache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function hash2(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/* Tileable periodic value noise on [0, period) */
function tileNoise(x, y, period, seed) {
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const x0 = ((Math.floor(x) % period) + period) % period;
  const y0 = ((Math.floor(y) % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const u = smooth(fx);
  const v = smooth(fy);
  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x1, y0, seed);
  const n01 = hash2(x0, y1, seed);
  const n11 = hash2(x1, y1, seed);
  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}

function tileFbm(u, v, baseFreq, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < octaves; o++) {
    sum += tileNoise(u * freq, v * freq, freq, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function mixRgb(a, b, t) {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k)
  ];
}

function shadeRgb(rgb, f) {
  return [
    clamp(Math.round(rgb[0] * f), 0, 255),
    clamp(Math.round(rgb[1] * f), 0, 255),
    clamp(Math.round(rgb[2] * f), 0, 255)
  ];
}

function configureTex(canvas, opts = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = opts.wrapS !== undefined ? opts.wrapS : THREE.RepeatWrapping;
  tex.wrapT = opts.wrapT !== undefined ? opts.wrapT : THREE.RepeatWrapping;
  if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = opts.anisotropy !== undefined ? opts.anisotropy : 4;
  tex.needsUpdate = true;
  return tex;
}

/* Convert a grayscale height Float32Array (size x size) into a seamless tangent-space normal CanvasTexture. */
function heightToNormalTex(height, size, strength, repeat) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  const idx = (x, y) => (((y % size) + size) % size) * size + (((x % size) + size) % size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = height[idx(x - 1, y - 1)];
      const t  = height[idx(x,     y - 1)];
      const tr = height[idx(x + 1, y - 1)];
      const l  = height[idx(x - 1, y    )];
      const r  = height[idx(x + 1, y    )];
      const bl = height[idx(x - 1, y + 1)];
      const b  = height[idx(x,     y + 1)];
      const br = height[idx(x + 1, y + 1)];
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      nx *= inv; ny *= inv; nz *= inv;
      const p = (y * size + x) * 4;
      d[p]     = clamp(Math.round((nx * 0.5 + 0.5) * 255), 0, 255);
      d[p + 1] = clamp(Math.round((ny * 0.5 + 0.5) * 255), 0, 255);
      d[p + 2] = clamp(Math.round((nz * 0.5 + 0.5) * 255), 0, 255);
      d[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return configureTex(c, { linear: true, repeat });
}

function roughToTex(roughArr, size, repeat) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = clamp(Math.round(roughArr[i] * 255), 0, 255);
    const p = i * 4;
    d[p] = d[p + 1] = d[p + 2] = v;
    d[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return configureTex(c, { linear: true, repeat });
}

/* ---- 1. WOOD PLANKS (indoor varnished hardwood or weathered exterior siding) ---- */
export function getWoodPBR(baseHex = '#cfa06b', opts = {}) {
  const weathered = !!opts.weathered;
  const repeat = opts.repeat || [2.2, 2.0];
  const key = `pbr:wood:${baseHex}:${weathered ? 1 : 0}:${repeat[0]}:${repeat[1]}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const base = hexToRgb(baseHex);
  const rows = weathered ? 10 : 6;
  const rh = size / rows;
  const seed = weathered ? 91 : 23;

  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / rh);
    const ry = (y % rh) / rh;
    const rowHue = 0.86 + hash2(row, 1, seed) * 0.24;
    const seamOff = Math.floor(hash2(row, 7, seed) * size);
    const edgeDistY = Math.min(ry, 1 - ry);
    const grooveY = edgeDistY < 0.045 ? (1 - edgeDistY / 0.045) : 0;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const sx = ((x + seamOff) % size) / size;
      const edgeDistX = Math.min(sx, 1 - sx);
      const grooveX = !weathered && edgeDistX < 0.012 ? (1 - edgeDistX / 0.012) : 0;
      const groove = Math.max(grooveY, grooveX);

      // Directional wood grain fibers + ring warp
      const warp = tileFbm(u, v, 4, 3, seed + row) * 0.22;
      const rings = Math.sin((ry * 16 + warp * 14 + row * 1.7) * Math.PI);
      const fine = tileFbm(u, v, 32, 2, seed + 5) * 0.5 + 0.5;
      const grain = rings * 0.5 + 0.5;
      const weatherMottle = weathered ? tileFbm(u, v, 8, 3, seed + 17) : 0.5;

      // Occasional subtle knot
      const kx = ((x + seamOff * 0.5) % size) / size - 0.5;
      const ky = ry - 0.52;
      const knot = Math.exp(-(kx * kx * 95 + ky * ky * 38)) * (hash2(row, 13, seed) > 0.55 ? 0.5 : 0);

      const shade = rowHue * (0.86 + grain * 0.16 + (fine - 0.5) * 0.08 - knot * 0.32 - (weathered ? (0.5 - weatherMottle) * 0.18 : 0));
      const grooveDark = 1 - groove * 0.62;
      let rgb = shadeRgb(base, shade * grooveDark);
      if (weathered && weatherMottle > 0.64) {
        rgb = mixRgb(rgb, [145, 138, 126], (weatherMottle - 0.64) * 0.75);
      }

      const i = y * size + x;
      const p = i * 4;
      img.data[p] = rgb[0];
      img.data[p + 1] = rgb[1];
      img.data[p + 2] = rgb[2];
      img.data[p + 3] = 255;

      height[i] = 0.72 + grain * 0.12 + fine * 0.08 - groove * 0.65 - knot * 0.15;
      rough[i] = clamp((weathered ? 0.78 : 0.36) + (1 - grain) * 0.14 + groove * 0.32 + (weathered ? weatherMottle * 0.14 : 0), 0.18, 0.96);
    }
  }
  g.putImageData(img, 0, 0);
  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, weathered ? 3.8 : 2.5, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 2. BRICK MASONRY ---- */
export function getBrickPBR(tintHex = '#c97458', repeat = [2, 2]) {
  const key = `pbr:brick:${tintHex}:${repeat[0]}:${repeat[1]}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const base = hexToRgb(tintHex);
  const mortar = [212, 206, 196];
  const rows = 8;
  const cols = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(v * rows);
    const ry = (v * rows) - row;
    const xShift = (row % 2) * 0.5;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cu = u * cols + xShift;
      const col = Math.floor(cu);
      const rx = cu - col;

      const grit = tileFbm(u, v, 24, 3, 53);
      const warp = (grit - 0.5) * 0.03;
      const inMortar = ry + warp < 0.095 || ry + warp > 0.905 || rx + warp < 0.05 || rx + warp > 0.95;

      const i = y * size + x;
      const p = i * 4;
      if (inMortar) {
        const mRgb = shadeRgb(mortar, 0.85 + grit * 0.22);
        img.data[p] = mRgb[0]; img.data[p + 1] = mRgb[1]; img.data[p + 2] = mRgb[2]; img.data[p + 3] = 255;
        height[i] = 0.22 + grit * 0.1;
        rough[i] = clamp(0.88 + grit * 0.08, 0.78, 0.98);
      } else {
        const brickSeed = hash2(col % cols, row, 109);
        const shade = 0.82 + brickSeed * 0.34 + (grit - 0.5) * 0.16;
        const bRgb = mixRgb(shadeRgb(base, shade), [118, 86, 72], Math.max(0, 0.55 - grit) * 0.45);
        img.data[p] = bRgb[0]; img.data[p + 1] = bRgb[1]; img.data[p + 2] = bRgb[2]; img.data[p + 3] = 255;
        const bevX = Math.min(rx - 0.05, 0.95 - rx);
        const bevY = Math.min(ry - 0.095, 0.905 - ry);
        const bevel = clamp(Math.min(bevX, bevY) / 0.06, 0, 1);
        height[i] = 0.65 + bevel * 0.22 + grit * 0.12;
        rough[i] = clamp(0.76 + (1 - grit) * 0.16, 0.62, 0.95);
      }
    }
  }
  g.putImageData(img, 0, 0);
  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, 4.4, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 3. STONE / FLAGSTONE / COBBLESTONE ---- */
export function getStonePBR(tintHex = '#cfc7ba', repeat = [2, 2]) {
  const key = `pbr:stone:${tintHex}:${repeat[0]}:${repeat[1]}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const base = hexToRgb(tintHex);

  // Tileable cellular Voronoi stones
  const cells = 5;
  const pts = [];
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      pts.push({
        x: (cx + 0.18 + hash2(cx, cy, 31) * 0.64) / cells,
        y: (cy + 0.18 + hash2(cx, cy, 73) * 0.64) / cells,
        tone: 0.78 + hash2(cx, cy, 137) * 0.36
      });
    }
  }

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let d1 = 9, d2 = 9, tone = 1;
      for (let k = 0; k < pts.length; k++) {
        let dx = Math.abs(u - pts[k].x);
        let dy = Math.abs(v - pts[k].y);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = Math.hypot(dx, dy);
        if (d < d1) { d2 = d1; d1 = d; tone = pts[k].tone; }
        else if (d < d2) d2 = d;
      }
      const edge = d2 - d1;
      const grit = tileFbm(u, v, 20, 3, 211);
      const moss = tileFbm(u, v, 8, 2, 307);
      const i = y * size + x;
      const p = i * 4;
      if (edge < 0.018) {
        const crevice = moss > 0.56 ? [92, 118, 76] : [112, 108, 98];
        const mRgb = shadeRgb(crevice, 0.75 + grit * 0.3);
        img.data[p] = mRgb[0]; img.data[p + 1] = mRgb[1]; img.data[p + 2] = mRgb[2]; img.data[p + 3] = 255;
        height[i] = 0.2 + grit * 0.08;
        rough[i] = 0.92;
      } else {
        const bevel = clamp((edge - 0.018) / 0.032, 0, 1);
        let rgb = shadeRgb(base, tone * (0.85 + grit * 0.26));
        if (moss > 0.68 && bevel < 0.7) rgb = mixRgb(rgb, [98, 128, 82], (moss - 0.68) * 1.4);
        img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
        height[i] = 0.55 + bevel * 0.28 + grit * 0.14;
        rough[i] = clamp(0.68 + (1 - grit) * 0.22, 0.5, 0.96);
      }
    }
  }
  g.putImageData(img, 0, 0);
  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, 4.2, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 4. ROOF SHINGLES / SLATE ---- */
export function getRoofShinglePBR(tintHex = '#6c5a7a', repeat = [2.5, 2.0]) {
  const key = `pbr:roof:${tintHex}:${repeat[0]}:${repeat[1]}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const base = hexToRgb(tintHex);
  const rows = 8;
  const cols = 6;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(v * rows);
    const ry = v * rows - row;
    const shift = (row % 2) * 0.5;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cu = u * cols + shift;
      const col = Math.floor(cu);
      const rx = cu - col;

      const grit = tileFbm(u, v, 32, 3, 419);
      const tileVar = 0.8 + hash2(col % cols, row, 431) * 0.34;
      const shadowEdge = ry < 0.14 ? (0.48 + (ry / 0.14) * 0.52) : 1.0;
      const sideSeam = Math.min(rx, 1 - rx) < 0.03 ? 0.62 : 1.0;
      const rgb = shadeRgb(base, tileVar * shadowEdge * sideSeam * (0.88 + grit * 0.22));
      const i = y * size + x;
      const p = i * 4;
      img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;

      const lip = ry * 0.65 + (Math.min(rx, 1 - rx) < 0.035 ? -0.3 : 0);
      height[i] = clamp(0.35 + lip + grit * 0.12, 0.05, 1.0);
      rough[i] = clamp(0.74 + (1 - grit) * 0.18, 0.55, 0.96);
    }
  }
  g.putImageData(img, 0, 0);
  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, 4.0, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 5. FABRIC WEAVE (clothing, upholstery, curtains, sails) ---- */
export function getFabricPBR(repeat = [3, 3]) {
  const key = `pbr:fabric:${repeat[0]}:${repeat[1]}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 128;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin((x / size) * Math.PI * 32) * 0.5 + 0.5;
      const weft = Math.sin((y / size) * Math.PI * 32) * 0.5 + 0.5;
      const checker = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0);
      const h = checker ? warp * 0.75 + weft * 0.25 : weft * 0.75 + warp * 0.25;
      const i = y * size + x;
      height[i] = 0.35 + h * 0.45 + tileFbm(x / size, y / size, 16, 2, 77) * 0.15;
      rough[i] = clamp(0.78 + (1 - h) * 0.16, 0.65, 0.96);
    }
  }
  const res = {
    normalMap: heightToNormalTex(height, size, 1.9, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 6. HAIR STRANDS ---- */
export function getHairPBR() {
  const key = 'pbr:hair';
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 128;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const strand = Math.sin((u * 48 + Math.sin(v * Math.PI * 2) * 0.35) * Math.PI * 2) * 0.5 + 0.5;
      const fine = tileNoise(u * 64, v * 8, 64, 151);
      const i = y * size + x;
      height[i] = 0.35 + strand * 0.42 + fine * 0.2;
      rough[i] = clamp(0.32 + (1 - strand) * 0.22, 0.22, 0.62);
    }
  }
  const res = {
    normalMap: heightToNormalTex(height, size, 1.6, [2, 1.5]),
    roughnessMap: roughToTex(rough, size, [2, 1.5])
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 7. SKIN MICRO-GRAIN ---- */
export function getSkinPBR() {
  const key = 'pbr:skin';
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 128;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = tileFbm(x / size, y / size, 16, 2, 19);
      const i = y * size + x;
      height[i] = 0.48 + n * 0.14;
      rough[i] = clamp(0.46 + n * 0.14, 0.36, 0.66);
    }
  }
  const res = {
    normalMap: heightToNormalTex(height, size, 0.55, [2, 2]),
    roughnessMap: roughToTex(rough, size, [2, 2])
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 8. BARK & FOLIAGE ---- */
export function getBarkPBR(baseHex = '#6c4b32', repeat = [1.5, 2.2]) {
  const key = `pbr:bark:${baseHex}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 128;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const base = hexToRgb(baseHex);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const furrow = tileFbm(u * 1.0, v * 0.25, 16, 3, 271);
      const detail = tileFbm(u, v, 24, 2, 281);
      const ridge = Math.pow(furrow, 0.85);
      const rgb = shadeRgb(base, 0.62 + ridge * 0.58 + (detail - 0.5) * 0.12);
      const i = y * size + x;
      const p = i * 4;
      img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
      height[i] = ridge * 0.72 + detail * 0.28;
      rough[i] = clamp(0.84 + (1 - ridge) * 0.12, 0.72, 0.98);
    }
  }
  g.putImageData(img, 0, 0);
  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, 4.6, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

export function getFoliagePBR(baseHex = '#3f8a42', repeat = [2, 2]) {
  const key = `pbr:leaf:${baseHex}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 128;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const base = hexToRgb(baseHex);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  g.fillStyle = `rgb(${shadeRgb(base, 0.62).join(',')})`;
  g.fillRect(0, 0, size, size);

  let s = 557;
  const rnd = () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 420; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 3 + rnd() * 7;
    const tone = 0.7 + rnd() * 0.58;
    const rgb = mixRgb(shadeRgb(base, tone), [168, 198, 92], rnd() * 0.25);
    g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -r || x + ox > size + r || y + oy < -r || y + oy > size + r) continue;
        g.beginPath();
        g.ellipse(x + ox, y + oy, r * 1.15, r * 0.72, rnd() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const pixels = g.getImageData(0, 0, size, size).data;
  for (let i = 0; i < size * size; i++) {
    const lum = (pixels[i * 4] * 0.3 + pixels[i * 4 + 1] * 0.59 + pixels[i * 4 + 2] * 0.11) / 255;
    height[i] = lum;
    rough[i] = clamp(0.55 + (1 - lum) * 0.28, 0.42, 0.88);
  }
  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, 2.8, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 9. WALLPAPER / VENETIAN PLASTER ---- */
export function getPlasterWallpaperPBR(hex = '#ffe0f0') {
  const key = `pbr:wall:${hex}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const base = hexToRgb(hex);
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const wainscot = v > 0.74;
    const chairRail = Math.abs(v - 0.74) < 0.018;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const plaster = tileFbm(u, v, 14, 3, 613);
      const linen = (Math.sin(u * Math.PI * 64) * Math.sin(v * Math.PI * 64)) * 0.5 + 0.5;
      const panel = wainscot ? (Math.sin(u * Math.PI * 8) > 0.92 ? -0.1 : 0.06) : 0;
      const stripe = !wainscot && (Math.floor(u * 12) % 2 === 0) ? 0.045 : 0;
      let rgb;
      if (chairRail) {
        rgb = [248, 244, 236];
      } else if (wainscot) {
        rgb = mixRgb(shadeRgb(base, 0.92 + plaster * 0.08 + panel), [245, 240, 232], 0.58);
      } else {
        rgb = shadeRgb(base, 0.92 + plaster * 0.12 + stripe);
      }
      const i = y * size + x;
      const p = i * 4;
      img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
      height[i] = chairRail ? 0.95 : wainscot ? 0.55 + panel * 2.2 : 0.45 + plaster * 0.16 + linen * 0.06;
      rough[i] = chairRail ? 0.42 : clamp(0.76 + (1 - plaster) * 0.15, 0.62, 0.94);
    }
  }
  g.putImageData(img, 0, 0);
  const res = {
    map: configureTex(c, { repeat: [2, 1] }),
    normalMap: heightToNormalTex(height, size, 2.2, [2, 1]),
    roughnessMap: roughToTex(rough, size, [2, 1])
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 10. TUFTED WOOL RUG ---- */
export function getRugPBR(main = '#e86a9e', accent = '#f2c85b') {
  const key = `pbr:rug:${main}:${accent}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = main;
  g.fillRect(0, 0, size, size);
  g.strokeStyle = 'rgba(255,250,242,0.58)';
  g.lineWidth = 10;
  g.beginPath(); g.arc(128, 128, 102, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = accent;
  g.lineWidth = 12;
  g.beginPath(); g.arc(128, 128, 72, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#faf5ea';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 38 : 17;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fill();

  const id = g.getImageData(0, 0, size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tuft = tileFbm(x / size, y / size, 32, 2, 709);
      const i = y * size + x;
      const p = i * 4;
      const f = 0.85 + tuft * 0.28;
      id.data[p] = clamp(Math.round(id.data[p] * f), 0, 255);
      id.data[p + 1] = clamp(Math.round(id.data[p + 1] * f), 0, 255);
      id.data[p + 2] = clamp(Math.round(id.data[p + 2] * f), 0, 255);
      height[i] = tuft;
      rough[i] = clamp(0.88 + (1 - tuft) * 0.1, 0.82, 0.99);
    }
  }
  g.putImageData(id, 0, 0);
  const res = {
    map: configureTex(c, { repeat: [1, 1] }),
    normalMap: heightToNormalTex(height, size, 2.6, [1, 1]),
    roughnessMap: roughToTex(rough, size, [1, 1])
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 11. REALISTIC PAINTING ---- */
export function getRealisticPaintingTex() {
  const key = 'pbr:painting:0';
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);
  const c = makeCanvas(256, 192);
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 130);
  sky.addColorStop(0, '#3a6eb8');
  sky.addColorStop(0.55, '#89b7df');
  sky.addColorStop(1, '#f4d9be');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 192);
  // Soft sun glow
  const sg = g.createRadialGradient(188, 56, 4, 188, 56, 60);
  sg.addColorStop(0, 'rgba(255,248,214,0.95)');
  sg.addColorStop(0.35, 'rgba(255,220,162,0.45)');
  sg.addColorStop(1, 'rgba(255,220,162,0)');
  g.fillStyle = sg;
  g.fillRect(0, 0, 256, 192);
  // Layered mountains
  const layers = [
    { col: '#7d8fa8', y: 112, a: 26, f: 0.025, s: 1.2 },
    { col: '#4f7a68', y: 128, a: 20, f: 0.032, s: 2.7 },
    { col: '#2f5e3e', y: 148, a: 14, f: 0.04, s: 4.1 }
  ];
  for (const L of layers) {
    g.fillStyle = L.col;
    g.beginPath();
    g.moveTo(0, 192);
    for (let x = 0; x <= 256; x += 8) {
      g.lineTo(x, L.y + Math.sin(x * L.f + L.s) * L.a + Math.cos(x * L.f * 1.9) * (L.a * 0.4));
    }
    g.lineTo(256, 192);
    g.closePath();
    g.fill();
  }
  // Subtle lake shimmer
  const lake = g.createLinearGradient(0, 152, 0, 192);
  lake.addColorStop(0, '#5f9bc2');
  lake.addColorStop(1, '#2f5a78');
  g.fillStyle = lake;
  g.fillRect(0, 154, 256, 38);
  g.fillStyle = 'rgba(255,240,196,0.45)';
  for (let i = 0; i < 8; i++) g.fillRect(160 + (i % 3) * 8, 158 + i * 4, 28 - i * 2, 1.5);
  const tex = configureTex(c, { repeat: [1, 1], wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  pbrTexCache.set(key, tex);
  return tex;
}

/* ---- 12. NATURAL GRASS / MEADOW TURF ---- */
export function getGrassPBR(repeat = [3, 3]) {
  const key = `pbr:grass:${repeat[0]}:${repeat[1]}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  const richGreen = [66, 118, 48];
  const oliveGreen = [98, 134, 58];
  const earthSoil = [104, 82, 54];
  const sunlitTip = [132, 168, 72];

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const patch = tileFbm(u, v, 6, 3, 17);
      const blades = tileFbm(u, v, 48, 2, 83);
      const micro = hash2(x, y, 47);

      let rgb = mixRgb(richGreen, oliveGreen, patch);
      if (patch < 0.31) rgb = mixRgb(rgb, earthSoil, (0.31 - patch) * 1.45);
      if (blades > 0.56) rgb = mixRgb(rgb, sunlitTip, (blades - 0.56) * 1.3);
      rgb = shadeRgb(rgb, 0.86 + micro * 0.24);

      const i = y * size + x;
      const p = i * 4;
      img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
      height[i] = blades * 0.72 + micro * 0.28;
      rough[i] = clamp(0.76 + (1 - blades) * 0.18, 0.62, 0.96);
    }
  }
  g.putImageData(img, 0, 0);

  // Tiny wildflower flecks
  let s = 313;
  const rnd = () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 42; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    g.fillStyle = i % 3 === 0 ? '#f7f1cf' : i % 3 === 1 ? '#f5d76e' : '#f2bdd0';
    g.beginPath(); g.arc(x, y, 1.6 + rnd() * 1.1, 0, Math.PI * 2); g.fill();
  }

  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, 3.2, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 13. BIOME TERRAIN PBR SETS (all 7 biomes) ---- */
export function getBiomeTerrainPBR(biome = 'forest') {
  const key = `pbr:biome:${biome}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  if (biome === 'forest') {
    const g = getGrassPBR([2.6, 2.6]);
    pbrTexCache.set(key, g);
    return g;
  }

  const size = 256;
  const repeat = [2.6, 2.6];
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  if (biome === 'ocean') {
    // Natural fine-grained golden beach sand with subtle organic wind ripples
    const dry = [214, 192, 148];
    const warm = [194, 168, 122];
    const wet = [152, 128, 88];
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const n = tileFbm(u, v, 5, 3, 29);
        const mottle = tileFbm(u, v, 10, 2, 43);
        const ripple = Math.sin((u * 14 + v * 5 + n * 1.4) * Math.PI * 2) * 0.5 + 0.5;
        const grain = hash2(x, y, 71);
        let rgb = mixRgb(warm, dry, mottle * 0.65 + ripple * 0.22 + 0.12);
        if (n < 0.34) rgb = mixRgb(rgb, wet, (0.34 - n) * 0.95);
        rgb = shadeRgb(rgb, 0.92 + grain * 0.14);
        const i = y * size + x; const p = i * 4;
        img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
        height[i] = ripple * 0.28 + mottle * 0.32 + grain * 0.4;
        rough[i] = clamp(0.74 + (1 - ripple) * 0.14 - (n < 0.34 ? 0.2 : 0), 0.42, 0.95);
      }
    }
    g.putImageData(img, 0, 0);
  } else if (biome === 'desert') {
    // Terracotta / golden sculpted wind dunes
    const light = [232, 192, 126];
    const mid = [208, 156, 86];
    const shadow = [172, 114, 58];
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const n = tileFbm(u, v, 4, 3, 101);
        const dune = Math.sin((u * 10 + n * 1.6) * Math.PI * 2) * 0.5 + 0.5;
        const ridge = Math.pow(dune, 0.72);
        const grain = hash2(x, y, 103);
        let rgb = mixRgb(shadow, mid, ridge);
        rgb = mixRgb(rgb, light, Math.max(0, ridge - 0.45) * 1.6);
        rgb = shadeRgb(rgb, 0.93 + grain * 0.12);
        const i = y * size + x; const p = i * 4;
        img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
        height[i] = ridge * 0.8 + grain * 0.2;
        rough[i] = clamp(0.76 + (1 - ridge) * 0.16, 0.64, 0.96);
      }
    }
    g.putImageData(img, 0, 0);
  } else if (biome === 'crystal') {
    // Faceted translucent quartz & amethyst geode stone
    const dark = [88, 66, 154];
    const mid = [138, 108, 212];
    const vein = [196, 240, 250];
    const pts = [];
    for (let cy = 0; cy < 6; cy++) for (let cx = 0; cx < 6; cx++) {
      pts.push({ x: (cx + hash2(cx, cy, 41)) / 6, y: (cy + hash2(cx, cy, 59)) / 6, t: hash2(cx, cy, 67) });
    }
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        let d1 = 9, d2 = 9, t = 0.5;
        for (const pt of pts) {
          let dx = Math.abs(u - pt.x), dy = Math.abs(v - pt.y);
          if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy;
          const d = Math.hypot(dx, dy);
          if (d < d1) { d2 = d1; d1 = d; t = pt.t; } else if (d < d2) d2 = d;
        }
        const edge = d2 - d1;
        const n = tileFbm(u, v, 16, 2, 131);
        let rgb = mixRgb(dark, mid, t * 0.85 + n * 0.15);
        if (edge < 0.015) rgb = mixRgb(rgb, vein, 1 - edge / 0.015);
        const i = y * size + x; const p = i * 4;
        img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
        height[i] = clamp(0.35 + (edge * 5) + n * 0.18, 0, 1);
        rough[i] = edge < 0.015 ? 0.18 : clamp(0.28 + t * 0.25, 0.2, 0.62);
      }
    }
    g.putImageData(img, 0, 0);
  } else if (biome === 'candy') {
    // Realistic glossy artisan sugar glaze / pastel terrazzo frosting with raised sprinkles
    const base = [242, 166, 200];
    const cream = [252, 228, 236];
    const berry = [226, 118, 164];
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const swirl = Math.sin((u * 4 + tileFbm(u, v, 5, 3, 211) * 2.5) * Math.PI * 2) * 0.5 + 0.5;
        const sugar = hash2(x, y, 223);
        let rgb = mixRgb(base, cream, swirl * 0.55);
        if (swirl < 0.24) rgb = mixRgb(rgb, berry, (0.24 - swirl) * 1.4);
        rgb = shadeRgb(rgb, 0.94 + sugar * 0.1);
        const i = y * size + x; const p = i * 4;
        img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
        height[i] = 0.45 + swirl * 0.25 + sugar * 0.22;
        rough[i] = clamp(0.28 + sugar * 0.2, 0.18, 0.55);
      }
    }
    g.putImageData(img, 0, 0);
    // Raised candy sprinkles painted onto albedo
    const spCols = ['#fff4b5', '#88ddf0', '#f76e9c', '#b7e89e', '#c59ef5'];
    let s = 881;
    const rnd = () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };
    for (let k = 0; k < 56; k++) {
      const sx = rnd() * size, sy = rnd() * size, ang = rnd() * Math.PI;
      g.save(); g.translate(sx, sy); g.rotate(ang);
      g.fillStyle = spCols[k % spCols.length];
      g.beginPath(); g.roundRect(-7, -2.5, 14, 5, 2.5); g.fill();
      g.restore();
    }
  } else if (biome === 'cloud') {
    // Soft sunlit cumulus velvet surface
    const hi = [250, 252, 255];
    const lo = [214, 228, 244];
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const puff = tileFbm(u, v, 6, 4, 353);
        const rgb = mixRgb(lo, hi, puff);
        const i = y * size + x; const p = i * 4;
        img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
        height[i] = puff;
        rough[i] = clamp(0.84 + (1 - puff) * 0.14, 0.72, 0.98);
      }
    }
    g.putImageData(img, 0, 0);
  } else {
    // galaxy: Cratered cosmic basalt regolith with shimmering mineral dust
    const base = [64, 52, 108];
    const rim = [122, 106, 178];
    const dust = [184, 152, 232];
    const craters = [];
    for (let k = 0; k < 14; k++) {
      craters.push({
        x: hash2(k, 1, 907),
        y: hash2(k, 2, 911),
        r: 0.05 + hash2(k, 3, 919) * 0.09
      });
    }
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const grit = tileFbm(u, v, 16, 3, 929);
        let h = grit * 0.5 + 0.35;
        let rgb = mixRgb(base, rim, grit * 0.48);
        for (const cr of craters) {
          let dx = Math.abs(u - cr.x), dy = Math.abs(v - cr.y);
          if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy;
          const d = Math.hypot(dx, dy) / cr.r;
          if (d < 1.25) {
            if (d < 0.85) {
              h -= (1 - d / 0.85) * 0.42;
              rgb = shadeRgb(rgb, 0.72 + (d / 0.85) * 0.25);
            } else {
              const t = 1 - Math.abs(d - 1.0) / 0.25;
              h += t * 0.22;
              rgb = mixRgb(rgb, dust, t * 0.42);
            }
          }
        }
        if (hash2(x, y, 991) > 0.992) rgb = [255, 234, 180];
        const i = y * size + x; const p = i * 4;
        img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
        height[i] = clamp(h, 0, 1);
        rough[i] = clamp(0.76 + (1 - grit) * 0.2, 0.58, 0.96);
      }
    }
    g.putImageData(img, 0, 0);
  }

  const normalStrength = biome === 'candy' ? 2.2 : biome === 'cloud' ? 1.8 : biome === 'galaxy' ? 4.8 : 3.8;
  const res = {
    map: configureTex(c, { repeat }),
    normalMap: heightToNormalTex(height, size, normalStrength, repeat),
    roughnessMap: roughToTex(rough, size, repeat)
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 14. CRATERED MOON PBR ---- */
export function getMoonPBR(tintHex = '#e6e2d8') {
  const key = `pbr:moon:${tintHex}`;
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const base = hexToRgb(tintHex);
  const craters = [];
  for (let k = 0; k < 24; k++) {
    craters.push({ x: hash2(k, 4, 701), y: hash2(k, 5, 709), r: 0.03 + hash2(k, 6, 719) * 0.08 });
  }
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = tileFbm(u, v, 10, 3, 733);
      let h = 0.5 + (n - 0.5) * 0.25;
      let f = 0.8 + n * 0.3;
      for (const cr of craters) {
        let dx = Math.abs(u - cr.x), dy = Math.abs(v - cr.y);
        if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy;
        const d = Math.hypot(dx, dy) / cr.r;
        if (d < 1.2) {
          if (d < 0.82) { h -= (1 - d / 0.82) * 0.35; f *= 0.72 + (d / 0.82) * 0.26; }
          else { const r = 1 - Math.abs(d - 0.98) / 0.22; h += r * 0.16; f *= 1 + r * 0.15; }
        }
      }
      const rgb = shadeRgb(base, f);
      const i = y * size + x; const p = i * 4;
      img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2]; img.data[p + 3] = 255;
      height[i] = clamp(h, 0, 1);
      rough[i] = 0.92;
    }
  }
  g.putImageData(img, 0, 0);
  const res = {
    map: configureTex(c, { repeat: [1, 1] }),
    normalMap: heightToNormalTex(height, size, 4.5, [1, 1]),
    roughnessMap: roughToTex(rough, size, [1, 1])
  };
  pbrTexCache.set(key, res);
  return res;
}

/* ---- 15. SOFT CONTACT SHADOW DECAL ---- */
export function getContactShadowTex() {
  const key = 'pbr:contact-shadow';
  if (pbrTexCache.has(key)) return pbrTexCache.get(key);
  const size = 128;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(12, 18, 28, 0.46)');
  grad.addColorStop(0.5, 'rgba(12, 18, 28, 0.20)');
  grad.addColorStop(1, 'rgba(12, 18, 28, 0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = configureTex(c, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, repeat: [1, 1] });
  pbrTexCache.set(key, tex);
  return tex;
}

export function createContactShadow(radius = 0.55, opacity = 0.85) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTex(),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  mesh.userData.isContactShadow = true;
  return mesh;
}

/* ---- 16. PHYSICALLY-BASED ATMOSPHERIC SKY DOME (Rayleigh/Mie + Volumetric-feeling clouds) ---- */
export function buildRealisticSkyDome(palette, opts = {}) {
  const sunDir = (opts.sunDir || new THREE.Vector3(0.45, 0.55, 0.7)).clone().normalize();
  const isNight = !!opts.isNight;
  const cloudAmount = opts.cloudAmount !== undefined ? opts.cloudAmount : (isNight ? 0.16 : 0.48);

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(palette.top) },
      uMidColor: { value: new THREE.Color(palette.mid) },
      uHorizonColor: { value: new THREE.Color(palette.bot) },
      uGroundColor: { value: new THREE.Color(palette.hemiGround || palette.bot) },
      uSunColor: { value: new THREE.Color(palette.sun || '#fff4d6') },
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
      uCloudAmount: { value: cloudAmount },
      uIsNight: { value: isNight ? 1.0 : 0.0 }
    },
    vertexShader: /* glsl */`
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uCloudAmount;
      uniform float uIsNight;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        // Rayleigh gradient tuned so elevated isometric views see rich blue/atmosphere sky instead of milky white horizon
        vec3 sky;
        if (h >= -0.08) {
          float t1 = smoothstep(-0.08, 0.16, h);
          float t2 = smoothstep(0.08, 0.62, h);
          sky = mix(uHorizonColor, uMidColor, t1);
          sky = mix(sky, uTopColor, t2);
        } else {
          float tg = smoothstep(-0.08, -0.58, h);
          sky = mix(uHorizonColor, mix(uMidColor * 0.72, uGroundColor * 0.78, 0.62), tg);
        }

        // Mie forward-scattering solar glow & crisp sun disc
        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieWide = pow(sunCos, 5.0) * (uIsNight > 0.5 ? 0.12 : 0.28);
        float mieTight = pow(sunCos, 48.0) * (uIsNight > 0.5 ? 0.2 : 0.48);
        float sunDisc = smoothstep(0.9985, 0.9994, sunCos) * (uIsNight > 0.5 ? 0.45 : 1.9);
        sky += uSunColor * (mieWide + mieTight + sunDisc) * smoothstep(-0.12, 0.04, h);

        // Soft warm atmospheric horizon belt (subtle, never washes out the frame)
        float horizonGlow = exp(-abs(h + 0.06) * 14.0) * (uIsNight > 0.5 ? 0.08 : 0.16);
        sky += mix(uHorizonColor, uSunColor, 0.4) * horizonGlow;

        // Volumetric-feeling drifting sky clouds visible in upper background
        if (h > -0.02 && uCloudAmount > 0.01) {
          vec2 cuv = dir.xz / (max(h, 0.0) + 0.34) * 1.35;
          vec2 drift = vec2(uTime * 0.016, uTime * 0.006);
          float c1 = fbm(cuv + drift);
          float c2 = fbm(cuv * 2.1 - drift * 0.7 + vec2(3.7, 1.9));
          float density = smoothstep(0.69 - uCloudAmount * 0.42, 0.88 - uCloudAmount * 0.16, c1 * 0.78 + c2 * 0.22);
          float lightSample = fbm(cuv + drift + normalize(uSunDir.xz + 0.001) * 0.18);
          float selfShadow = clamp(1.0 - (lightSample - c1) * 2.4, 0.22, 1.0);
          float horizonFade = smoothstep(-0.02, 0.14, h);

          vec3 cloudShadow = mix(uTopColor * 0.68, uMidColor * 0.82, 0.45);
          vec3 cloudLit = mix(vec3(1.0, 0.985, 0.95), uSunColor * 1.05, 0.22);
          if (uIsNight > 0.5) {
            cloudShadow = vec3(0.08, 0.07, 0.22);
            cloudLit = vec3(0.32, 0.26, 0.54);
          }
          vec3 cloudCol = mix(cloudShadow, cloudLit, selfShadow);
          cloudCol += uSunColor * pow(sunCos, 8.0) * 0.3 * (1.0 - density * 0.35);
          sky = mix(sky, cloudCol, density * horizonFade * (uIsNight > 0.5 ? 0.38 : 0.72));
        }

        // Subtle crisp stars at night or high zenith
        if (uIsNight > 0.5 && h > -0.05) {
          vec2 suv = floor(dir.xz / (abs(h) + 0.35) * 140.0);
          float st = hash21(suv + vec2(floor(h * 40.0)));
          if (st > 0.9945) {
            float tw = 0.65 + 0.35 * sin(uTime * 2.5 + st * 900.0);
            sky += vec3(0.95, 0.94, 1.0) * tw * smoothstep(-0.05, 0.25, h) * 0.9;
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(95, 40, 28), mat);
  mesh.renderOrder = -10;
  mesh.userData.isRealisticSky = true;
  return mesh;
}

/* ---- 17. PROCEDURAL PMREM ENVIRONMENT MAP (for real reflections on glass, water, metal, candy) ---- */
export function buildPMREMEnv(renderer, biomeKey, palette) {
  const key = `env:${biomeKey}`;
  if (envCache.has(key)) return envCache.get(key);
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();

    // Sky hemisphere gradient dome
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(18, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          uTop: { value: new THREE.Color(palette.top) },
          uMid: { value: new THREE.Color(palette.mid) },
          uBot: { value: new THREE.Color(palette.hemiGround || palette.bot) },
          uSun: { value: new THREE.Color(palette.sun || '#fff5d8') }
        },
        vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot; uniform vec3 uSun;
          varying vec3 vD;
          void main(){
            float y = vD.y;
            vec3 col = y > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.75, y)) : mix(uMid * 0.85, uBot * 0.7, smoothstep(0.0, -0.55, y));
            float sunDot = max(dot(vD, normalize(vec3(0.55, 0.65, 0.5))), 0.0);
            col += uSun * (pow(sunDot, 28.0) * 3.8 + pow(sunDot, 4.0) * 0.45);
            gl_FragColor = vec4(col, 1.0);
          }
        `
      })
    );
    envScene.add(dome);

    // Bright soft studio bounce panels for crisp curved highlights
    const lightPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.sun || '#fff7e8').multiplyScalar(2.2), side: THREE.DoubleSide })
    );
    lightPanel.position.set(8, 10, 7);
    lightPanel.lookAt(0, 0, 0);
    envScene.add(lightPanel);

    const fillPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.hemiSky || '#d8eeff').multiplyScalar(1.35), side: THREE.DoubleSide })
    );
    fillPanel.position.set(-10, 5, -6);
    fillPanel.lookAt(0, 0, 0);
    envScene.add(fillPanel);

    const rt = pmrem.fromScene(envScene, 0.025);
    pmrem.dispose();
    envCache.set(key, rt.texture);
    return rt.texture;
  } catch (err) {
    return null;
  }
}

/* ---- 18. ANIMATED REALISTIC REFLECTIVE WATER SHADER ---- */
export function createRealisticWaterMaterial(opts = {}) {
  const shallow = opts.shallow || '#2fa6bd';
  const deep = opts.deep || '#0b4466';
  const skyCol = opts.sky || '#9bd1f2';
  const sunCol = opts.sun || '#fff3d1';
  const foamCol = opts.foam || '#f4fafe';
  const innerR = opts.innerR !== undefined ? opts.innerR : 8.7;
  const opacity = opts.opacity !== undefined ? opts.opacity : 0.9;

  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(shallow) },
      uDeep: { value: new THREE.Color(deep) },
      uSky: { value: new THREE.Color(skyCol) },
      uSun: { value: new THREE.Color(sunCol) },
      uFoam: { value: new THREE.Color(foamCol) },
      uSunDir: { value: (opts.sunDir || new THREE.Vector3(0.45, 0.65, 0.6)).clone().normalize() },
      uInnerR: { value: innerR },
      uOpacity: { value: opacity }
    },
    vertexShader: /* glsl */`
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w1 = sin(p.x * 1.15 + uTime * 1.6) * cos(p.z * 0.95 + uTime * 1.2) * 0.035;
        float w2 = sin((p.x + p.z) * 2.1 - uTime * 2.1) * 0.018;
        p.y += w1 + w2;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uSky;
      uniform vec3 uSun;
      uniform vec3 uFoam;
      uniform vec3 uSunDir;
      uniform float uInnerR;
      uniform float uOpacity;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float h21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float n2(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
          mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float waveHeight(vec2 p) {
        float t = uTime * 0.55;
        float a = n2(p * 1.15 + vec2(t, t * 0.45));
        float b = n2(p * 2.45 - vec2(t * 0.72, -t * 0.85));
        float c = n2(p * 5.1 + vec2(-t * 0.4, t * 0.9));
        return a * 0.52 + b * 0.32 + c * 0.16;
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float eps = 0.08;
        float h0 = waveHeight(xz);
        float hx = waveHeight(xz + vec2(eps, 0.0));
        float hz = waveHeight(xz + vec2(0.0, eps));
        vec3 N = normalize(vec3((h0 - hx) * 1.9, 1.0, (h0 - hz) * 1.9));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Fresnel sky + sun reflection
        float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        float radial = length(xz);
        float depthT = smoothstep(uInnerR - 0.1, uInnerR + 2.6, radial);
        vec3 bodyCol = mix(uShallow, uDeep, depthT);

        // Reflected sky & sparkling sun glint
        vec3 R = reflect(-V, N);
        vec3 skyRefl = mix(uSky * 0.95, uSky * 1.25 + uSun * 0.18, clamp(R.y, 0.0, 1.0));
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 140.0) * 2.4;
        float glint = pow(max(dot(N, H), 0.0), 28.0) * 0.25;

        // Subtle caustic shimmer in shallow band
        float caustic = pow(max(0.0, h0 - 0.46) * 2.0, 2.2) * (1.0 - depthT * 0.7) * 0.35;
        vec3 col = mix(bodyCol + uShallow * caustic, skyRefl, clamp(fresnel * 0.78, 0.0, 0.85));
        col += uSun * (spec + glint);

        // Shoreline gentle lapping foam
        if (uInnerR > 0.1) {
          float shoreWave = sin(radial * 4.5 - uTime * 2.6 + h0 * 3.0) * 0.5 + 0.5;
          float shoreBand = 1.0 - smoothstep(uInnerR, uInnerR + 0.95, radial);
          float foamMask = smoothstep(0.48, 0.82, shoreBand * 0.85 + shoreWave * shoreBand * 0.45);
          col = mix(col, uFoam, foamMask * 0.72);
        }

        gl_FragColor = vec4(col, uOpacity);
      }
    `
  });
}

/* ---- 19. LIGHTWEIGHT FILMIC POST-PROCESSING (Bloom + Color Grading + Vignette) ---- */
export class FilmicComposer {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = false;
    this.failed = false;
    this.width = 1;
    this.height = 1;
    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quadMesh = new THREE.Mesh(this.quadGeo, null);
    this.quadScene.add(this.quadMesh);

    this.sceneRT = null;
    this.bloomRT1 = null;
    this.bloomRT2 = null;

    this._initShaders();
  }

  _initShaders() {
    this.extractMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: null },
        uThreshold: { value: 0.78 }
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tInput;
        uniform float uThreshold;
        varying vec2 vUv;
        void main() {
          vec3 col = min(max(texture2D(tInput, vUv).rgb, vec3(0.0)), vec3(3.5));
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float soft = smoothstep(uThreshold, uThreshold + 0.55, lum);
          gl_FragColor = vec4(col * soft * 0.72, 1.0);
        }
      `
    });

    this.blurMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: null },
        uDir: { value: new THREE.Vector2(1 / 256, 0) }
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tInput;
        uniform vec2 uDir;
        varying vec2 vUv;
        void main() {
          vec3 s = texture2D(tInput, vUv).rgb * 0.227027;
          s += texture2D(tInput, vUv + uDir * 1.3846).rgb * 0.316216;
          s += texture2D(tInput, vUv - uDir * 1.3846).rgb * 0.316216;
          s += texture2D(tInput, vUv + uDir * 3.2308).rgb * 0.070270;
          s += texture2D(tInput, vUv - uDir * 3.2308).rgb * 0.070270;
          gl_FragColor = vec4(s, 1.0);
        }
      `
    });

    this.compositeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uBloomStrength: { value: 0.16 },
        uExposure: { value: 0.92 },
        uContrast: { value: 1.16 },
        uSaturation: { value: 1.18 },
        uWarmth: { value: 0.02 },
        uVignette: { value: 0.24 }
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform float uBloomStrength;
        uniform float uExposure;
        uniform float uContrast;
        uniform float uSaturation;
        uniform float uWarmth;
        uniform float uVignette;
        varying vec2 vUv;

        vec3 acesFilm(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        vec3 linearToSrgb(vec3 c) {
          return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
        }

        void main() {
          vec3 col = max(texture2D(tScene, vUv).rgb, vec3(0.0));
          vec3 bloom = max(texture2D(tBloom, vUv).rgb, vec3(0.0));
          col += bloom * uBloomStrength;

          // ACES Filmic tone mapping in linear HDR space
          col *= uExposure;
          col = acesFilm(col);

          // Rich filmic S-curve contrast BEFORE sRGB encode so shadows stay grounded & crisp
          col = mix(col, smoothstep(0.0, 1.0, col), clamp((uContrast - 1.0) * 1.9, 0.0, 0.45));

          // Subtle filmic split-tone: warm golden highlights, cool crisp shadows
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col += vec3(uWarmth, uWarmth * 0.45, -uWarmth * 0.55) * smoothstep(0.32, 0.92, lum);
          col += vec3(-uWarmth * 0.35, -uWarmth * 0.1, uWarmth * 0.5) * (1.0 - smoothstep(0.0, 0.42, lum));

          // Natural vibrance
          float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(vec3(l2), col, uSaturation);

          // Soft optical lens vignette
          vec2 d = (vUv - 0.5) * vec2(1.0, 0.9);
          float vig = 1.0 - dot(d, d) * uVignette * 1.85;
          col *= clamp(vig, 0.72, 1.0);

          gl_FragColor = vec4(linearToSrgb(clamp(col, 0.0, 1.0)), 1.0);
        }
      `
    });
  }

  _tryCreateTargets(rw, rh, bw, bh, type) {
    const baseOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type
    };
    const s = new THREE.WebGLRenderTarget(rw, rh, Object.assign({}, baseOpts, { depthBuffer: true, stencilBuffer: false }));
    const b1 = new THREE.WebGLRenderTarget(bw, bh, Object.assign({}, baseOpts, { depthBuffer: false, stencilBuffer: false }));
    const b2 = new THREE.WebGLRenderTarget(bw, bh, Object.assign({}, baseOpts, { depthBuffer: false, stencilBuffer: false }));
    // Verify framebuffer completeness (guards iOS/Safari HalfFloat render-target quirks)
    const gl = this.renderer.getContext();
    this.renderer.setRenderTarget(s);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    this.renderer.setRenderTarget(null);
    if (!ok) {
      s.dispose(); b1.dispose(); b2.dispose();
      return false;
    }
    this.sceneRT = s;
    this.bloomRT1 = b1;
    this.bloomRT2 = b2;
    return true;
  }

  _allocTargets(w, h) {
    this.disposeTargets();
    const pr = Math.min(this.renderer.getPixelRatio() || 1, 2);
    const rw = Math.max(16, Math.round(w * pr));
    const rh = Math.max(16, Math.round(h * pr));
    const bw = Math.max(8, Math.round(rw * 0.25));
    const bh = Math.max(8, Math.round(rh * 0.25));

    const gl = this.renderer.getContext();
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const canHalfFloat = isWebGL2 && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    let ok = false;
    if (canHalfFloat) {
      ok = this._tryCreateTargets(rw, rh, bw, bh, THREE.HalfFloatType);
    }
    if (!ok) {
      ok = this._tryCreateTargets(rw, rh, bw, bh, THREE.UnsignedByteType);
    }
    if (!ok) {
      this.failed = true;
      return;
    }
    this.width = w;
    this.height = h;
  }

  resize(w, h) {
    if (this.failed) return;
    if (w <= 0 || h <= 0) return;
    try {
      this._allocTargets(w, h);
    } catch (err) {
      this.failed = true;
    }
  }

  disposeTargets() {
    if (this.sceneRT) { this.sceneRT.dispose(); this.sceneRT = null; }
    if (this.bloomRT1) { this.bloomRT1.dispose(); this.bloomRT1 = null; }
    if (this.bloomRT2) { this.bloomRT2.dispose(); this.bloomRT2 = null; }
  }

  setMood(isNight, exposure = 0.88) {
    if (!this.compositeMat) return;
    this.extractMat.uniforms.uThreshold.value = isNight ? 0.65 : 1.35;
    this.compositeMat.uniforms.uBloomStrength.value = isNight ? 0.34 : 0.14;
    this.compositeMat.uniforms.uExposure.value = exposure;
    this.compositeMat.uniforms.uWarmth.value = isNight ? 0.008 : 0.018;
    this.compositeMat.uniforms.uVignette.value = isNight ? 0.28 : 0.22;
  }

  render(scene, camera) {
    if (!this.enabled || this.failed) {
      this.renderer.render(scene, camera);
      return;
    }
    if (!this.sceneRT) {
      const sz = new THREE.Vector2();
      this.renderer.getSize(sz);
      this.resize(Math.max(1, sz.x), Math.max(1, sz.y));
      if (!this.sceneRT) {
        this.renderer.render(scene, camera);
        return;
      }
    }
    try {
      // Pass 1: main scene into offscreen RT (already tone-mapped by renderer)
      this.renderer.setRenderTarget(this.sceneRT);
      this.renderer.render(scene, camera);

      // Pass 2: extract bright spots to quarter-res
      this.extractMat.uniforms.tInput.value = this.sceneRT.texture;
      this.quadMesh.material = this.extractMat;
      this.renderer.setRenderTarget(this.bloomRT1);
      this.renderer.render(this.quadScene, this.quadCam);

      // Pass 3: horizontal Gaussian blur
      this.blurMat.uniforms.tInput.value = this.bloomRT1.texture;
      this.blurMat.uniforms.uDir.value.set(1.2 / this.bloomRT1.width, 0);
      this.quadMesh.material = this.blurMat;
      this.renderer.setRenderTarget(this.bloomRT2);
      this.renderer.render(this.quadScene, this.quadCam);

      // Pass 4: vertical Gaussian blur
      this.blurMat.uniforms.tInput.value = this.bloomRT2.texture;
      this.blurMat.uniforms.uDir.value.set(0, 1.2 / this.bloomRT1.height);
      this.quadMesh.material = this.blurMat;
      this.renderer.setRenderTarget(this.bloomRT1);
      this.renderer.render(this.quadScene, this.quadCam);

      // Pass 5: composite filmic grade + soft bloom to screen
      this.compositeMat.uniforms.tScene.value = this.sceneRT.texture;
      this.compositeMat.uniforms.tBloom.value = this.bloomRT1.texture;
      this.quadMesh.material = this.compositeMat;
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.quadScene, this.quadCam);
    } catch (err) {
      this.failed = true;
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, camera);
    }
  }
}
