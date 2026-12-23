/* Procedural textures, PBR material factory, render-style toggle, and sky/cloud helpers for Mirlil's World. */
import * as THREE from '../vendor/three.module.min.js';
import {
  getWoodPBR,
  getBrickPBR,
  getStonePBR,
  getRoofShinglePBR,
  getFabricPBR,
  getHairPBR,
  getSkinPBR,
  getBarkPBR,
  getFoliagePBR,
  getPlasterWallpaperPBR,
  getRugPBR,
  getRealisticPaintingTex,
  getGrassPBR,
  getBiomeTerrainPBR,
  getMoonPBR,
  buildRealisticSkyDome
} from './pbr.js';

const texCache = new Map();
const STYLE_KEY = 'au_render_style';

function loadInitialStyle() {
  try {
    const saved = window.localStorage.getItem(STYLE_KEY);
    if (saved === 'classic' || saved === 'realistic') return saved;
  } catch (err) { /* ignore storage restrictions */ }
  return 'realistic';
}

let currentStyle = typeof window !== 'undefined' ? loadInitialStyle() : 'realistic';

export function getRenderStyle() {
  return currentStyle;
}

export function isRealistic() {
  return currentStyle === 'realistic';
}

export function setRenderStyle(style) {
  const next = style === 'classic' ? 'classic' : 'realistic';
  currentStyle = next;
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(STYLE_KEY, next);
  } catch (err) { /* ignore */ }
  return next;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function woodTexture(base = '#e9c698', grain = '#d7ad79') {
  if (isRealistic()) return getWoodPBR(base).map;
  const key = 'wood:' + base + ':' + grain;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    g.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(120,70,20,0.06)';
    g.fillRect(0, r * rh, 256, rh);
    g.strokeStyle = grain;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, r * rh);
    g.lineTo(256, r * rh);
    g.stroke();
    const offset = (r % 2) * 128 + 64;
    g.beginPath();
    g.moveTo(offset, r * rh);
    g.lineTo(offset, (r + 1) * rh);
    g.stroke();
    g.strokeStyle = 'rgba(120,72,30,0.12)';
    g.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const y = r * rh + 6 + k * 8;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(80, y + 2, 170, y - 2, 256, y);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function wallpaperTexture(hex = '#ffe0f0') {
  if (isRealistic()) return getPlasterWallpaperPBR(hex).map;
  const key = 'wall:' + hex;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = hex;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,0.16)';
  for (let x = 0; x < 256; x += 32) {
    g.fillRect(x, 0, 14, 256);
  }
  g.fillStyle = 'rgba(255,255,255,0.28)';
  for (let y = 16; y < 256; y += 48) {
    for (let x = 22; x < 256; x += 48) {
      g.beginPath();
      g.arc(x + ((y / 48) % 2) * 16, y, 3.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.24)';
  g.fillRect(0, 196, 256, 60);
  g.fillStyle = 'rgba(0,0,0,0.06)';
  g.fillRect(0, 194, 256, 3);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function rugTexture(main = '#ff7ab8', accent = '#ffe14a') {
  if (isRealistic()) return getRugPBR(main, accent).map;
  const key = 'rug:' + main + ':' + accent;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = main;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 102, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = accent;
  g.lineWidth = 12;
  g.beginPath();
  g.arc(128, 128, 72, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#fffdf8';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 40 : 18;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function paintingTexture(variant = 0) {
  if (isRealistic()) return getRealisticPaintingTex();
  const key = 'art:' + variant;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(192, 144);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 144);
  grad.addColorStop(0, '#9be3ff');
  grad.addColorStop(0.65, '#ffd7f2');
  grad.addColorStop(1, '#fff3b8');
  g.fillStyle = grad;
  g.fillRect(0, 0, 192, 144);
  const colors = ['#ff5d8f', '#ffb703', '#ffe14a', '#4cd97b', '#49d6ff', '#9b5de5'];
  for (let i = 0; i < colors.length; i++) {
    g.strokeStyle = colors[i];
    g.lineWidth = 6;
    g.beginPath();
    g.arc(96, 118, 72 - i * 6, Math.PI, 0);
    g.stroke();
  }
  g.fillStyle = '#6fe298';
  g.beginPath();
  g.arc(46, 152, 66, 0, Math.PI * 2);
  g.arc(146, 156, 72, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffe14a';
  g.beginPath();
  g.arc(154, 34, 16, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function biomeGroundTexture(biome) {
  if (isRealistic()) return getBiomeTerrainPBR(biome).map;
  const key = 'ground:' + biome;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const palettes = {
    candy: { bg: '#ff96c8', spots: ['#fff1a8', '#b8f4ff', '#ffd6f2', '#ff5d8f'] },
    ocean: { bg: '#f6df9e', spots: ['#fff3c8', '#e6c678', '#b8f4ff'] },
    crystal: { bg: '#8a6cff', spots: ['#c8fff4', '#d8b4ff', '#ff99e6'] },
    forest: { bg: '#57c268', spots: ['#7de086', '#3ca050', '#ffe784'] },
    desert: { bg: '#f4c057', spots: ['#ffd87a', '#de9b36', '#fff2be'] },
    cloud: { bg: '#f7fbff', spots: ['#ffffff', '#dceeff', '#ffe8f7'] },
    galaxy: { bg: '#3e2589', spots: ['#ff8ad4', '#6ee7ff', '#ffe14a', '#6442c4'] }
  };
  const pal = palettes[biome] || palettes.forest;
  g.fillStyle = pal.bg;
  g.fillRect(0, 0, 256, 256);
  let seed = 42;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    g.fillStyle = pal.spots[Math.floor(rnd() * pal.spots.length)];
    g.globalAlpha = biome === 'candy' ? 0.55 : 0.28;
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 4 + rnd() * (biome === 'candy' ? 9 : 18);
    g.beginPath();
    if (biome === 'candy' && i % 2 === 0) {
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * Math.PI);
      g.fillRect(-r, -2.5, r * 2, 5);
      g.restore();
    } else {
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function skyDomeTexture(topHex, midHex, botHex, stars = false) {
  const key = `sky:${topHex}:${midHex}:${botHex}:${stars ? 1 : 0}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, botHex);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  if (stars) {
    let s = 1337;
    const rnd = () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i++) {
      const x = rnd() * 512;
      const y = rnd() * 190;
      const r = 0.7 + rnd() * 1.9;
      g.fillStyle = i % 7 === 0 ? '#ffe794' : i % 11 === 0 ? '#ffb0eb' : '#ffffff';
      g.globalAlpha = 0.45 + rnd() * 0.55;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Gently ground overly neon hex colors in Realistic Mode while keeping Miriam's fun palette recognizable. */
function toneColor(color, kind) {
  const c = new THREE.Color(color);
  if (!isRealistic()) return c;
  if (kind === 'candy' || kind === 'crystal' || kind === 'gold' || kind === 'gem') return c;
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (kind === 'leaf' || kind === 'grass') {
    hsl.s = Math.min(hsl.s, 0.52);
    hsl.l = Math.max(0.18, Math.min(0.46, hsl.l * 0.88));
    c.setHSL(hsl.h, hsl.s, hsl.l);
  } else if (kind === 'skin' || kind === 'hair' || kind === 'fabric') {
    hsl.s = Math.min(hsl.s, 0.72);
    c.setHSL(hsl.h, hsl.s, hsl.l);
  } else if (kind === 'siding' || kind === 'roof' || kind === 'plaster' || kind === 'brick' || kind === 'stone') {
    hsl.s = Math.min(hsl.s, 0.56);
    hsl.l = Math.max(0.14, Math.min(0.86, hsl.l * 0.94));
    c.setHSL(hsl.h, hsl.s, hsl.l);
  }
  return c;
}

export function stdMat(color, opts = {}) {
  const baseParams = {
    color: toneColor(color, opts.kind),
    roughness: opts.roughness !== undefined ? opts.roughness : 0.58,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity || 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    side: opts.side !== undefined ? opts.side : THREE.FrontSide,
    map: opts.map || null
  };

  if (!isRealistic()) {
    return new THREE.MeshStandardMaterial(baseParams);
  }

  const kind = opts.kind || '';
  const phys = Object.assign({}, baseParams, {
    envMapIntensity: opts.envMapIntensity !== undefined ? opts.envMapIntensity : 0.95
  });

  if (kind === 'skin') {
    const pbr = getSkinPBR();
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.18, 0.18);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.62;
    phys.metalness = 0.0;
    phys.sheen = 0.28;
    phys.sheenRoughness = 0.65;
    phys.sheenColor = new THREE.Color('#ffd6c4');
    phys.envMapIntensity = 0.62;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'hair') {
    const pbr = getHairPBR();
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.45, 0.45);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.42;
    phys.metalness = 0.06;
    phys.sheen = 0.48;
    phys.sheenRoughness = 0.38;
    phys.sheenColor = toneColor(color, 'hair').clone().lerp(new THREE.Color('#ffffff'), 0.42);
    phys.clearcoat = 0.18;
    phys.clearcoatRoughness = 0.45;
    phys.envMapIntensity = 1.05;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'fabric') {
    const pbr = getFabricPBR(opts.repeat || [6, 6]);
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.14, 0.14);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.86;
    phys.metalness = 0.0;
    phys.sheen = 0.42;
    phys.sheenRoughness = 0.72;
    phys.sheenColor = toneColor(color, 'fabric').clone().lerp(new THREE.Color('#fff9f0'), 0.42);
    phys.envMapIntensity = 0.42;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'leather') {
    const pbr = getSkinPBR();
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.32, 0.32);
    phys.roughness = 0.38;
    phys.metalness = 0.05;
    phys.clearcoat = 0.32;
    phys.clearcoatRoughness = 0.35;
    phys.envMapIntensity = 1.1;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'glass') {
    phys.roughness = 0.06;
    phys.metalness = 0.08;
    phys.clearcoat = 1.0;
    phys.clearcoatRoughness = 0.04;
    phys.reflectivity = 1.0;
    phys.envMapIntensity = 2.0;
    phys.emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity * 0.65 : 0;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'candy') {
    phys.roughness = opts.roughness !== undefined ? Math.min(opts.roughness, 0.24) : 0.18;
    phys.metalness = 0.02;
    phys.clearcoat = 0.92;
    phys.clearcoatRoughness = 0.1;
    phys.envMapIntensity = 1.45;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'crystal' || kind === 'gem') {
    phys.roughness = 0.09;
    phys.metalness = 0.14;
    phys.clearcoat = 1.0;
    phys.clearcoatRoughness = 0.06;
    phys.reflectivity = 1.0;
    phys.envMapIntensity = 1.9;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'gold' || kind === 'metal') {
    phys.metalness = kind === 'gold' ? 0.86 : Math.max(0.75, phys.metalness);
    phys.roughness = kind === 'gold' ? 0.2 : Math.min(0.28, phys.roughness);
    phys.envMapIntensity = 1.65;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'wood') {
    const pbr = getWoodPBR(color, { weathered: false, repeat: opts.repeat || [2.2, 2.0] });
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.55, 0.55);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.85;
    phys.metalness = 0.02;
    phys.clearcoat = opts.varnished ? 0.38 : 0.08;
    phys.clearcoatRoughness = 0.32;
    phys.envMapIntensity = opts.varnished ? 1.15 : 0.78;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'siding') {
    const pbr = getWoodPBR(color, { weathered: true, repeat: opts.repeat || [2.0, 1.4] });
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.95, 0.95);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.95;
    phys.metalness = 0.0;
    phys.envMapIntensity = 0.65;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'brick') {
    const pbr = getBrickPBR(color, opts.repeat || [1.8, 1.4]);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(1.05, 1.05);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.98;
    phys.metalness = 0.0;
    phys.envMapIntensity = 0.55;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'stone') {
    const pbr = getStonePBR(color, opts.repeat || [2.0, 2.0]);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.95, 0.95);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.95;
    phys.metalness = 0.02;
    phys.envMapIntensity = 0.72;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'roof') {
    const pbr = getRoofShinglePBR(toneColor(color, 'roof').getStyle(), opts.repeat || [2.6, 1.8]);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(1.0, 1.0);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.94;
    phys.metalness = 0.02;
    phys.envMapIntensity = 0.48;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'grass') {
    const pbr = getGrassPBR(opts.repeat || [3.0, 3.0]);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.85, 0.85);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.96;
    phys.metalness = 0.0;
    phys.envMapIntensity = 0.6;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'bark') {
    const pbr = getBarkPBR(color, opts.repeat || [1.4, 2.0]);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(1.15, 1.15);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.98;
    phys.metalness = 0.0;
    phys.envMapIntensity = 0.5;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'leaf') {
    const pbr = getFoliagePBR(color, opts.repeat || [2, 2]);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.85, 0.85);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.85;
    phys.metalness = 0.0;
    phys.sheen = 0.16;
    phys.sheenRoughness = 0.8;
    phys.sheenColor = new THREE.Color('#cfe48a');
    phys.envMapIntensity = 0.72;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'plaster') {
    const pbr = getPlasterWallpaperPBR(color);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.55, 0.55);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.94;
    phys.metalness = 0.0;
    phys.envMapIntensity = 0.6;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'rug') {
    const pbr = getRugPBR(color, opts.accent || '#f2c85b');
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(0.32, 0.32);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.98;
    phys.metalness = 0.0;
    phys.sheen = 0.28;
    phys.sheenColor = new THREE.Color('#fff5e6');
    phys.envMapIntensity = 0.32;
    return new THREE.MeshPhysicalMaterial(phys);
  }

  if (kind === 'moon') {
    const pbr = getMoonPBR(color);
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(1.15, 1.15);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = 0.96;
    phys.metalness = 0.0;
    phys.emissiveIntensity = opts.emissiveIntensity ? opts.emissiveIntensity * 0.35 : 0;
    phys.envMapIntensity = 0.55;
    return new THREE.MeshStandardMaterial(phys);
  }

  if (kind === 'biome') {
    const pbr = getBiomeTerrainPBR(opts.biome || 'forest');
    phys.color = new THREE.Color('#ffffff');
    phys.map = pbr.map;
    phys.normalMap = pbr.normalMap;
    phys.normalScale = new THREE.Vector2(opts.biome === 'candy' ? 0.42 : opts.biome === 'ocean' ? 0.52 : 0.85, opts.biome === 'candy' ? 0.42 : opts.biome === 'ocean' ? 0.52 : 0.85);
    phys.roughnessMap = pbr.roughnessMap;
    phys.roughness = opts.biome === 'candy' ? 0.62 : opts.biome === 'crystal' ? 0.52 : 0.96;
    phys.metalness = opts.biome === 'crystal' ? 0.14 : 0.0;
    if (opts.biome === 'candy') {
      phys.clearcoat = 0.42;
      phys.clearcoatRoughness = 0.22;
      phys.envMapIntensity = 0.62;
    } else if (opts.biome === 'crystal') {
      phys.clearcoat = 0.72;
      phys.clearcoatRoughness = 0.14;
      phys.envMapIntensity = 1.1;
    } else {
      phys.envMapIntensity = 0.38;
    }
    return new THREE.MeshPhysicalMaterial(phys);
  }

  return new THREE.MeshStandardMaterial(phys);
}

export function buildSkyDome(palette, withStars = false, opts = {}) {
  if (isRealistic()) {
    return buildRealisticSkyDome(palette, {
      sunDir: opts.sunDir,
      isNight: !!opts.isNight,
      cloudAmount: opts.cloudAmount
    });
  }
  const geo = new THREE.SphereGeometry(85, 32, 20);
  const tex = skyDomeTexture(palette.top, palette.mid, palette.bot, withStars);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return mesh;
}

export function buildClouds(count = 7, color = '#ffffff', radius = 26, height = 11) {
  const group = new THREE.Group();
  const real = isRealistic();
  const mat = real
    ? new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color).lerp(new THREE.Color('#fff9f0'), 0.35),
        roughness: 0.96,
        metalness: 0,
        sheen: 0.4,
        sheenColor: new THREE.Color('#fff0dc'),
        transparent: true,
        opacity: 0.86,
        envMapIntensity: 0.9
      })
    : stdMat(color, { roughness: 0.9, metalness: 0, transparent: true, opacity: 0.92 });
  const puffs = real
    ? [
        [0, 0.08, 0, 1.55],
        [-1.35, -0.18, 0.25, 1.08],
        [1.4, -0.12, -0.12, 1.18],
        [0.42, 0.52, 0.18, 0.95],
        [-0.55, 0.42, -0.25, 0.88],
        [0.95, 0.22, 0.45, 0.72],
        [-0.9, 0.15, -0.42, 0.78]
      ]
    : [
        [0, 0, 0, 1.35],
        [-1.1, -0.15, 0.2, 0.95],
        [1.15, -0.1, -0.1, 1.05],
        [0.35, 0.45, 0.15, 0.85],
        [-0.45, 0.35, -0.25, 0.8]
      ];
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Group();
    const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.35;
    const dist = radius + (i % 3) * 5;
    cloud.position.set(Math.cos(angle) * dist, height + (i % 3) * 2.2, Math.sin(angle) * dist);
    const scale = (real ? 1.05 : 0.85) + (i % 4) * 0.25;
    cloud.scale.set(scale * (real ? 1.45 : 1.15), scale * (real ? 0.52 : 0.72), scale * (real ? 1.15 : 1));
    for (const [x, y, z, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, real ? 16 : 14, real ? 12 : 10), mat);
      m.position.set(x, y, z);
      cloud.add(m);
    }
    cloud.userData.orbitAngle = angle;
    cloud.userData.orbitDist = dist;
    cloud.userData.orbitSpeed = 0.012 + (i % 3) * 0.007;
    cloud.userData.baseY = cloud.position.y;
    group.add(cloud);
  }
  return group;
}

export function buildStarfield(count = 160, spread = 58) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = isRealistic()
    ? [
        new THREE.Color('#fffef6'),
        new THREE.Color('#ffe5bd'),
        new THREE.Color('#cce2ff'),
        new THREE.Color('#f7d8ec')
      ]
    : [
        new THREE.Color('#ffffff'),
        new THREE.Color('#ffe894'),
        new THREE.Color('#b8f4ff'),
        new THREE.Color('#ffb3e6')
      ];
  let s = 9001;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(2 * rnd() - 1);
    const r = spread * (0.55 + rnd() * 0.45);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.75 + 2;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const col = palette[i % palette.length];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: isRealistic() ? 0.52 : 0.65,
    vertexColors: true,
    transparent: true,
    opacity: isRealistic() ? 0.85 : 0.9,
    fog: false
  });
  return new THREE.Points(geo, mat);
}

/* Realistic natural multi-cluster tree helper with gentle wind sway tagging */
export function createNaturalTree(variant = 'oak', scale = 1, seed = 1) {
  const g = new THREE.Group();
  const barkMat = stdMat('#6b4d33', { kind: 'bark', roughness: 0.92 });
  const leafPalette = variant === 'pine'
    ? ['#285936', '#336b3d', '#3e7844']
    : ['#3c7a38', '#4d8a3f', '#609a47'];
  const leafMats = leafPalette.map((col) => stdMat(col, { kind: 'leaf', roughness: 0.78 }));

  if (variant === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.55, 10), barkMat);
    trunk.position.y = 0.75;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);
    const canopy = new THREE.Group();
    canopy.userData.sway = true;
    canopy.userData.swayPhase = seed * 1.3;
    const tiers = [
      [1.25, 1.35, 1.65, 0],
      [0.98, 1.25, 2.38, 1],
      [0.7, 1.15, 3.02, 2],
      [0.42, 0.85, 3.55, 2]
    ];
    for (const [r, h, y, mIdx] of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), leafMats[mIdx]);
      cone.position.y = y;
      cone.rotation.y = seed * 0.7 + y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      canopy.add(cone);
    }
    g.add(canopy);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.5, 10), barkMat);
    trunk.position.y = 0.75;
    trunk.rotation.z = Math.sin(seed * 2.1) * 0.06;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);
    const canopy = new THREE.Group();
    canopy.userData.sway = true;
    canopy.userData.swayPhase = seed * 1.7;
    const clusters = [
      [0, 2.05, 0, 0.88, 0],
      [-0.58, 1.82, 0.28, 0.64, 1],
      [0.62, 1.88, -0.22, 0.68, 1],
      [0.12, 2.58, -0.1, 0.62, 2],
      [-0.28, 1.98, -0.52, 0.56, 0],
      [0.34, 1.95, 0.48, 0.55, 2]
    ];
    for (const [cx, cy, cz, r, mIdx] of clusters) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMats[mIdx]);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.08, 0.88, 1.04);
      puff.rotation.set(seed * 0.3, seed * 0.9 + cx, 0);
      puff.castShadow = true;
      puff.receiveShadow = true;
      canopy.add(puff);
    }
    g.add(canopy);
  }
  g.scale.setScalar(scale);
  return g;
}

export const BIOME_SKIES = {
  candy: { top: '#ff96d2', mid: '#ffd8f0', bot: '#fff4cb', fog: '#ffdff3', sun: '#fff3d6', hemiSky: '#ffe3f6', hemiGround: '#ff98c4' },
  ocean: { top: '#3aa8ff', mid: '#9be0ff', bot: '#dffaff', fog: '#b8ebff', sun: '#fff6d8', hemiSky: '#c4f0ff', hemiGround: '#40a0e0' },
  crystal: { top: '#5a39c8', mid: '#b99cff', bot: '#e8d8ff', fog: '#d3c2ff', sun: '#f2e8ff', hemiSky: '#e4d8ff', hemiGround: '#7d56e0' },
  forest: { top: '#55b8ff', mid: '#b2e8ff', bot: '#e9ffe8', fog: '#ccf2e6', sun: '#fff4cf', hemiSky: '#d4f5ff', hemiGround: '#66b56d' },
  desert: { top: '#ff9b5e', mid: '#ffd89e', bot: '#fff3cc', fog: '#ffe4b8', sun: '#fff0c2', hemiSky: '#ffe9c4', hemiGround: '#e2a346' },
  cloud: { top: '#78beff', mid: '#cde9ff', bot: '#ffffff', fog: '#e6f4ff', sun: '#ffffff', hemiSky: '#e8f5ff', hemiGround: '#b8d7f5' },
  galaxy: { top: '#0c0826', mid: '#211559', bot: '#4a268c', fog: '#1d134c', sun: '#d8c8ff', hemiSky: '#9a80ff', hemiGround: '#2f1a68' },
  studio: { top: '#7aa7ff', mid: '#c9dfff', bot: '#fff1fa', fog: '#dfeaff', sun: '#fff6e4', hemiSky: '#e6f0ff', hemiGround: '#cfa8ff' },
  house: { top: '#76c4ff', mid: '#c8ecff', bot: '#fff5df', fog: '#d8f1ff', sun: '#fff5d8', hemiSky: '#e2f4ff', hemiGround: '#98d688' }
};

export const BIOME_SKIES_REALISTIC = {
  candy:   { top: '#2c5ca8', mid: '#8c9ad1', bot: '#ebcad6', fog: '#e3c8d4', sun: '#ffefd0', hemiSky: '#ebdcf0', hemiGround: '#99607a', sunDir: [0.58, 0.46, 0.66], fogDensity: 0.0045, cloudAmount: 0.46 },
  ocean:   { top: '#185499', mid: '#4b94cc', bot: '#c4e0f2', fog: '#b5d6eb', sun: '#fff2cf', hemiSky: '#b0d8f5', hemiGround: '#2c6880', sunDir: [0.56, 0.52, 0.64], fogDensity: 0.0042, cloudAmount: 0.5 },
  crystal: { top: '#1a1547', mid: '#493c8a', bot: '#9f8fd1', fog: '#7e6fb5', sun: '#ebe0ff', hemiSky: '#b6a8e8', hemiGround: '#3d2e6b', sunDir: [0.46, 0.48, 0.74], fogDensity: 0.0055, cloudAmount: 0.28, isNight: true },
  forest:  { top: '#1f5aa6', mid: '#5f9ed1', bot: '#d2e0cc', fog: '#bed4c7', sun: '#fff0c4', hemiSky: '#b8dcf7', hemiGround: '#3e6634', sunDir: [0.56, 0.44, 0.7], fogDensity: 0.0045, cloudAmount: 0.5 },
  desert:  { top: '#26539c', mid: '#a87e64', bot: '#e8c492', fog: '#d9b88c', sun: '#ffe3ad', hemiSky: '#f0cfa8', hemiGround: '#8c6230', sunDir: [0.64, 0.34, 0.68], fogDensity: 0.0052, cloudAmount: 0.24 },
  cloud:   { top: '#2668bd', mid: '#72b0e3', bot: '#dcecf7', fog: '#cde2f2', sun: '#fff6e0', hemiSky: '#cce3f7', hemiGround: '#9cb5cc', sunDir: [0.52, 0.55, 0.65], fogDensity: 0.004, cloudAmount: 0.62 },
  galaxy:  { top: '#040310', mid: '#0f0b28', bot: '#261b54', fog: '#120d2e', sun: '#ced8ff', hemiSky: '#6368ad', hemiGround: '#1d163b', sunDir: [0.38, 0.6, 0.7], fogDensity: 0.005, cloudAmount: 0.14, isNight: true },
  studio:  { top: '#244f8a', mid: '#638db8', bot: '#cfc9c4', fog: '#b8c3cf', sun: '#fff0d1', hemiSky: '#c4d8ed', hemiGround: '#756e68', sunDir: [0.54, 0.54, 0.65], fogDensity: 0.004, cloudAmount: 0.42 },
  house:   { top: '#1e5ba8', mid: '#62a0d4', bot: '#e2dac6', fog: '#c7d9d4', sun: '#fff0c9', hemiSky: '#bfe0fa', hemiGround: '#4a6b3d', sunDir: [0.58, 0.46, 0.66], fogDensity: 0.0042, cloudAmount: 0.48 }
};

export function getSkyPalette(biomeKey) {
  const table = isRealistic() ? BIOME_SKIES_REALISTIC : BIOME_SKIES;
  return table[biomeKey] || table.studio;
}
