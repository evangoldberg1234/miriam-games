/* Stylized 3D Furniture, Exterior Houses, and Walk-In Dollhouse Interior builder. */
import * as THREE from '../vendor/three.module.min.js';
import { stdMat, woodTexture, wallpaperTexture, rugTexture, paintingTexture, isRealistic, createNaturalTree } from './materials.js';
import { createAvatar3D } from './avatar3d.js';
import { createContactShadow } from './pbr.js';

export const ROOM_COLS = 4;
export const ROOM_ROWS = 3;
export const CELL_W = 2.05;
export const CELL_D = 1.95;
export const ROOM_W = ROOM_COLS * CELL_W;
export const ROOM_D = ROOM_ROWS * CELL_D;

function lookupColor(listName, id, fallback) {
  const cat = window.AUCatalog;
  if (cat && cat[listName]) {
    const found = cat.byId(cat[listName], id);
    if (found && found.color) return found.color;
  }
  return fallback;
}

function enableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function cellCenter(c, r) {
  return {
    x: (c - (ROOM_COLS - 1) / 2) * CELL_W,
    z: (r - (ROOM_ROWS - 1) / 2) * CELL_D
  };
}

export function cellOf(x, z) {
  const c = Math.floor((x + ROOM_W / 2) / CELL_W);
  const r = Math.floor((z + ROOM_D / 2) / CELL_D);
  if (c < 0 || c >= ROOM_COLS || r < 0 || r >= ROOM_ROWS) return null;
  return { c, r };
}

export function createFurniture3D(kind, trimColor = '#7c5cff') {
  const g = new THREE.Group();
  const real = isRealistic();
  const woodMat = stdMat('#c9945e', { kind: 'wood', varnished: true, roughness: 0.56, map: woodTexture('#d9a46c', '#bf854c') });
  const darkWood = stdMat('#7a4e2d', { kind: 'wood', varnished: false, roughness: 0.68 });
  const creamMat = stdMat('#fffdf6', { kind: 'fabric', roughness: 0.72 });
  const trimMat = stdMat(trimColor, { kind: 'fabric', roughness: 0.65 });
  const goldMat = stdMat('#ffd23f', { kind: 'gold', roughness: 0.22, metalness: 0.75 });

  if (kind === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.26, 1.32), woodMat);
    frame.position.y = 0.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.85, 0.14), woodMat);
    head.position.set(0, 0.52, -0.62);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.22, 1.18), creamMat);
    mattress.position.y = 0.4;
    const duvet = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.84), trimMat);
    duvet.position.set(0, 0.42, 0.18);
    const pillow1 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), stdMat('#ffe3f1', { roughness: 0.7 }));
    pillow1.scale.set(1.2, 0.48, 0.85);
    pillow1.position.set(-0.34, 0.58, -0.34);
    const pillow2 = pillow1.clone();
    pillow2.position.x = 0.34;
    g.add(frame, head, mattress, duvet, pillow1, pillow2);
    // Corner posts
    for (const sx of [-0.74, 0.74]) {
      for (const sz of [-0.6, 0.6]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.28, 10), darkWood);
        leg.position.set(sx, 0.14, sz);
        g.add(leg);
      }
    }
  } else if (kind === 'couch') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.36, 0.92), trimMat);
    base.position.y = 0.28;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.64, 0.26), trimMat);
    back.position.set(0, 0.62, -0.35);
    for (const sx of [-0.76, 0.76]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.56, 8, 12), trimMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(sx, 0.48, 0.02);
      g.add(arm);
    }
    for (const sx of [-0.38, 0.38]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.66), stdMat('#fff7e8', { roughness: 0.75 }));
      cushion.position.set(sx, 0.48, 0.06);
      g.add(cushion);
    }
    const throwP = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), stdMat('#ffe14a', { roughness: 0.7 }));
    throwP.scale.set(1, 0.9, 0.5);
    throwP.position.set(-0.48, 0.68, -0.14);
    throwP.rotation.z = 0.25;
    g.add(base, back, throwP);
  } else if (kind === 'lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.09, 18), goldMat);
    base.position.y = 0.045;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.15, 12), woodMat);
    pole.position.y = 0.62;
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.38, 0.42, 20),
      stdMat('#fff4b8', { roughness: 0.45, emissive: '#ffcf56', emissiveIntensity: 0.65 })
    );
    shade.position.y = 1.24;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), goldMat);
    finial.position.y = 1.48;
    const bulb = new THREE.PointLight('#ffe08a', 1.4, 5.2, 2);
    bulb.position.y = 1.18;
    g.add(base, pole, shade, finial, bulb);
  } else if (kind === 'rug') {
    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.88, 0.045, 28),
      real
        ? stdMat(trimColor, { kind: 'rug', accent: '#f2c85b', roughness: 0.94 })
        : stdMat('#ffffff', { roughness: 0.9, map: rugTexture(trimColor, '#ffe14a') })
    );
    rug.position.y = 0.025;
    rug.receiveShadow = true;
    g.add(rug);
  } else if (kind === 'plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 16), stdMat('#c4684a', { roughness: 0.82, metalness: 0.02 }));
    pot.position.y = 0.21;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 18), stdMat('#b35b3f', { roughness: 0.82 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.4;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 14), stdMat('#4d3523', { kind: 'bark', roughness: 0.95 }));
    soil.position.y = 0.4;
    const leafMat = stdMat('#3d8a45', { kind: 'leaf', roughness: 0.6 });
    const leafLight = stdMat('#58a64f', { kind: 'leaf', roughness: 0.56 });
    g.add(pot, rim, soil);
    const frondGroup = new THREE.Group();
    if (real) { frondGroup.userData.sway = true; frondGroup.userData.swayPhase = 1.1; }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), i % 2 === 0 ? leafMat : leafLight);
      leaf.scale.set(0.75, 1.5, 0.42);
      leaf.position.set(Math.cos(a) * 0.18, 0.65 + (i % 2) * 0.14, Math.sin(a) * 0.18);
      leaf.rotation.y = -a;
      leaf.rotation.z = 0.38;
      frondGroup.add(leaf);
    }
    g.add(frondGroup);
  } else if (kind === 'window') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.24, 0.14), creamMat);
    frame.position.set(0, 1.55, -0.35);
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 1.02, 0.16),
      stdMat(real ? '#9cd4f5' : '#b5ecff', { kind: 'glass', roughness: 0.08, emissive: '#7cd8ff', emissiveIntensity: real ? 0.35 : 0.45 })
    );
    pane.position.set(0, 1.55, -0.34);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.08, 0.18), creamMat);
    mullV.position.set(0, 1.55, -0.33);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.18), creamMat);
    mullH.position.set(0, 1.55, -0.33);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.24), woodMat);
    sill.position.set(0, 0.92, -0.31);
    for (const sx of [-0.66, 0.66]) {
      const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 1.32, 12), trimMat);
      curtain.position.set(sx, 1.54, -0.26);
      g.add(curtain);
    }
    g.add(frame, pane, mullV, mullH, sill);
  } else if (kind === 'shelf') {
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.54, 0.08), darkWood);
    backPanel.position.set(0, 0.77, -0.2);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.54, 0.48), woodMat);
    sideL.position.set(-0.67, 0.77, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.67;
    const topPlank = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.09, 0.52), woodMat);
    topPlank.position.set(0, 1.52, 0.01);
    const botPlank = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.1, 0.5), woodMat);
    botPlank.position.set(0, 0.05, 0);
    g.add(backPanel, sideL, sideR, topPlank, botPlank);
    const bookColors = ['#ff5d8f', '#49d6ff', '#ffe14a', '#6ee798', '#a97bff', '#ff8a3d'];
    for (let row = 0; row < 3; row++) {
      const shelfY = 0.1 + row * 0.46;
      if (row > 0) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.44), woodMat);
        plank.position.set(0, shelfY, 0.01);
        g.add(plank);
      }
      for (let b = 0; b < 6; b++) {
        const bh = 0.28 + ((b + row) % 3) * 0.05;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.15, bh, 0.32),
          stdMat(bookColors[(b + row * 2) % bookColors.length], { roughness: 0.45 })
        );
        book.position.set(-0.47 + b * 0.185, shelfY + 0.03 + bh / 2, 0.04);
        if (b === 5 && row === 1) book.rotation.z = 0.18;
        g.add(book);
      }
    }
  } else if (kind === 'table') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 24), woodMat);
    top.position.y = 0.62;
    g.add(top);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.6, 10), darkWood);
      leg.position.set(Math.cos(a) * 0.44, 0.3, Math.sin(a) * 0.44);
      g.add(leg);
    }
    // Cute teacup + saucer
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.03, 14), creamMat);
    saucer.position.set(0.18, 0.685, 0.08);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 12), trimMat);
    cup.position.set(0.18, 0.75, 0.08);
    g.add(saucer, cup);
  } else if (kind === 'chair') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.72), trimMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 0.14), trimMat);
    back.position.set(0, 0.78, -0.3);
    g.add(seat, back);
    for (const sx of [-0.3, 0.3]) {
      for (const sz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.42, 10), woodMat);
        leg.position.set(sx, 0.21, sz);
        g.add(leg);
      }
    }
  } else if (kind === 'art') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.04, 0.1), goldMat);
    frame.position.set(0, 1.62, -0.36);
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.84),
      stdMat('#ffffff', { roughness: 0.45, map: paintingTexture(0) })
    );
    canvas.position.set(0, 1.62, -0.305);
    g.add(frame, canvas);
  } else if (kind === 'flowers') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.44, 16), woodMat);
    stand.position.y = 0.22;
    const vase = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), stdMat('#9be3ff', { kind: 'glass', roughness: 0.08, metalness: 0.08, transparent: true, opacity: real ? 0.78 : 1 }));
    vase.scale.set(0.85, 1.2, 0.85);
    vase.position.y = 0.66;
    g.add(stand, vase);
    const colors = ['#ff5d8f', '#ffe14a', '#a97bff', '#ff8bd2', '#49d6ff'];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), stdMat('#43b862', { roughness: 0.6 }));
      stem.position.set(Math.cos(a) * 0.1, 0.96, Math.sin(a) * 0.1);
      stem.rotation.z = -Math.cos(a) * 0.25;
      stem.rotation.x = Math.sin(a) * 0.25;
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), stdMat(colors[i], { roughness: 0.4 }));
      bloom.position.set(Math.cos(a) * 0.17, 1.14 + (i % 2) * 0.08, Math.sin(a) * 0.17);
      g.add(stem, bloom);
    }
  } else if (kind === 'petbed') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.15, 12, 24), trimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.12, 20), stdMat('#fff4d8', { roughness: 0.85 }));
    pad.position.y = 0.08;
    const toy = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), stdMat('#49d6ff', { roughness: 0.4 }));
    toy.position.set(0.16, 0.2, 0.1);
    g.add(ring, pad, toy);
  }

  enableShadows(g);
  return g;
}

/* Exterior stylized 3D House model (used on Planets and as charming miniatures). */
export function createExteriorHouse3D(house = {}, scale = 1) {
  const wallColor = lookupColor('walls', house.wall, '#ffe0f0');
  const trimColor = lookupColor('trims', house.trim, '#7c5cff');
  const style = house.style || 'cottage';
  const real = isRealistic();

  const g = new THREE.Group();
  const wallKind = style === 'castle' ? 'stone' : style === 'candy' ? 'candy' : style === 'cloud' ? 'fabric' : 'siding';
  const roofKind = style === 'candy' ? 'candy' : style === 'castle' ? 'stone' : 'roof';
  const wallMat = stdMat(wallColor, { kind: wallKind, repeat: [1.8, 1.3], roughness: 0.62 });
  const trimMat = stdMat(trimColor, { kind: roofKind, repeat: [2.4, 1.8], roughness: 0.5 });
  const doorMat = stdMat('#7a4e2d', { kind: 'wood', varnished: true, repeat: [1, 1], roughness: 0.58 });
  const winMat = stdMat(real ? '#ffe7a6' : '#fff3b0', { kind: 'glass', roughness: 0.08, emissive: '#ffcf56', emissiveIntensity: real ? 0.65 : 0.55 });
  const whiteMat = stdMat('#f6f3ec', { kind: 'plaster', roughness: 0.62 });
  const brassMat = stdMat('#e5c158', { kind: 'gold', roughness: 0.2, metalness: 0.85 });

  // Cozy stone/flagstone foundation pad
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.48, 0.16, 20),
    stdMat('#cfc7b8', { kind: 'stone', repeat: [2.2, 2.2], roughness: 0.85 })
  );
  pad.position.y = 0.08;
  g.add(pad);
  if (real) {
    const sh = createContactShadow(1.85, 0.72);
    sh.position.y = 0.012;
    g.add(sh);
    // Cute stepping stone leading out the front door
    for (let s = 0; s < 2; s++) {
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24 - s * 0.03, 0.26 - s * 0.03, 0.06, 8),
        stdMat('#c8bfb0', { kind: 'stone', repeat: [1, 1] })
      );
      stone.position.set(s === 0 ? 0.06 : -0.1, 0.03, 1.56 + s * 0.52);
      stone.receiveShadow = true;
      g.add(stone);
    }
  }

  if (style === 'tree') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.2, 14), stdMat('#6b4d33', { kind: 'bark' }));
    trunk.position.y = 0.62;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.2), wallMat);
    cabin.position.y = 1.42;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.78, 4), trimMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.28;
    const leafMat = stdMat('#3c7a38', { kind: 'leaf', roughness: 0.65 });
    const leafGroup = new THREE.Group();
    if (real) { leafGroup.userData.sway = true; leafGroup.userData.swayPhase = 0.8; }
    for (const [x, y, z, r] of [[-0.85, 1.7, -0.35, 0.65], [0.88, 1.8, -0.2, 0.62], [0, 2.55, -0.45, 0.72]]) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, real ? 1 : 0), leafMat);
      leaf.position.set(x, y, z);
      leafGroup.add(leaf);
    }
    g.add(leafGroup);
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.08), stdMat('#b88450', { kind: 'wood', roughness: 0.6 }));
    ladder.position.set(0, 0.58, 0.58);
    g.add(trunk, cabin, roof, ladder);
  } else if (style === 'castle') {
    const keep = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.28, 1.35), wallMat);
    keep.position.y = 0.78;
    g.add(keep);
    for (const sx of [-0.88, 0.88]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 1.75, 16), wallMat);
      tower.position.set(sx, 1.02, 0.15);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.78, 16), trimMat);
      spire.position.set(sx, 2.26, 0.15);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.04), stdMat('#ffe14a', { roughness: 0.4 }));
      flag.position.set(sx + 0.16, 2.62, 0.15);
      g.add(tower, spire, flag);
    }
    const door = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.28, 6, 12), doorMat);
    door.position.set(0, 0.46, 0.66);
    g.add(door);
  } else if (style === 'ship') {
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), trimMat);
    hull.scale.set(1.22, 0.75, 0.82);
    hull.position.y = 0.82;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.84, 1.02), wallMat);
    cabin.position.y = 1.1;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 10), doorMat);
    mast.position.set(0, 2.05, 0);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.78, 0.06), whiteMat);
    sail.position.set(0, 2.18, 0.08);
    g.add(hull, cabin, mast, sail);
  } else if (style === 'candy') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.15, 20), wallMat);
    body.position.y = 0.72;
    const frosting = new THREE.Mesh(new THREE.SphereGeometry(1.08, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), trimMat);
    frosting.position.y = 1.24;
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), stdMat('#ff477e', { roughness: 0.22 }));
    cherry.position.y = 2.4;
    const door = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.3, 6, 12), stdMat('#8d4e2a', { roughness: 0.5 }));
    door.position.set(0, 0.45, 0.96);
    g.add(body, frosting, cherry, door);
  } else if (style === 'cloud') {
    const puffs = [[-0.65, 0.42, 0, 0.58], [0.65, 0.42, 0, 0.58], [0, 0.48, 0.35, 0.62], [0, 0.48, -0.35, 0.62]];
    for (const [x, y, z, r] of puffs) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), whiteMat);
      p.position.set(x, y, z);
      g.add(p);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), wallMat);
    dome.position.y = 0.78;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.11, 10, 24, Math.PI), trimMat);
    arch.position.set(0, 0.92, -0.15);
    const door = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.28, 6, 12), trimMat);
    door.position.set(0, 0.78, 0.85);
    g.add(dome, arch, door);
  } else {
    // cottage with shingled roof, brick chimney, reflective glass windows & brass knob
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.18, 1.44), wallMat);
    body.position.y = 0.74;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.52, 0.92, 4), trimMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.76;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.28), stdMat('#b5644a', { kind: 'brick', repeat: [0.8, 1.2] }));
    chimney.position.set(0.55, 1.92, -0.3);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.08), doorMat);
    door.position.set(0, 0.5, 0.72);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), brassMat);
    knob.position.set(0.13, 0.48, 0.78);
    for (const sx of [-0.52, 0.52]) {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.09), whiteMat);
      winFrame.position.set(sx, 0.84, 0.71);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), winMat);
      win.position.set(sx, 0.84, 0.72);
      g.add(winFrame, win);
    }
    g.add(body, roof, chimney, door, knob);
  }

  g.scale.setScalar(scale);
  enableShadows(g);
  return g;
}

/* Walk-in 3D Dollhouse Interior Diorama for Houses mode. */
export function buildHouseDiorama(house, avatars, selectedItem, popKey) {
  const group = new THREE.Group();
  const real = isRealistic();
  const wallColor = lookupColor('walls', house.wall, '#ffe0f0');
  const trimColor = lookupColor('trims', house.trim, '#7c5cff');

  // Floating sunny meadow island surrounding the dollhouse so the 3D scene feels alive
  const meadow = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 8.6, 2.2, 36),
    stdMat('#6fd67c', { kind: 'grass', repeat: [3.5, 3.5], roughness: 0.9 })
  );
  meadow.position.y = -1.22;
  meadow.receiveShadow = true;
  group.add(meadow);

  const rimDirt = new THREE.Mesh(
    new THREE.CylinderGeometry(8.6, 5.2, 1.8, 24),
    stdMat('#9c7754', { kind: 'stone', repeat: [3.2, 1.4], roughness: 0.95 })
  );
  rimDirt.position.y = -3.1;
  group.add(rimDirt);

  // Decorative garden trees, bushes & stepping-stone walkway outside the room
  const treeSpots = [[-7.2, -4.6], [7.3, -4.2], [-7.8, 2.5], [7.6, 2.2]];
  treeSpots.forEach(([tx, tz], idx) => {
    if (real) {
      const tree = createNaturalTree(idx % 2 === 0 ? 'oak' : 'pine', 1.05 + (idx % 2) * 0.14, idx + 3);
      tree.position.set(tx, -0.1, tz);
      group.add(tree);
      const tShadow = createContactShadow(1.35, 0.58);
      tShadow.position.set(tx, -0.1, tz);
      group.add(tShadow);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.1, 10), stdMat('#9c683d', { roughness: 0.75 }));
      trunk.position.set(tx, 0.45, tz);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), stdMat('#4cc469', { roughness: 0.7 }));
      crown.position.set(tx, 1.55, tz);
      crown.castShadow = true;
      group.add(trunk, crown);
    }
  });

  if (real) {
    // Cozy flagstone garden walkway leading from front of the dollhouse
    for (let s = 0; s < 5; s++) {
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58 - (s % 2) * 0.08, 0.62 - (s % 2) * 0.08, 0.08, 9),
        stdMat('#c9c1b2', { kind: 'stone', repeat: [1, 1] })
      );
      stone.position.set((s % 2 === 0 ? 0.16 : -0.16), -0.08, 3.9 + s * 1.15);
      stone.receiveShadow = true;
      stone.castShadow = true;
      group.add(stone);
    }
    // Natural shrub clusters flanking the terrace
    const bushMat = stdMat('#3f7a38', { kind: 'leaf' });
    const flowerCols = ['#f2d76d', '#eb9eb8', '#f5f2e6'];
    [[-5.3, 3.9], [5.4, 3.8], [-5.9, -1.0], [5.8, -1.4]].forEach(([bx, bz], i) => {
      const bush = new THREE.Group();
      bush.position.set(bx, 0.25, bz);
      bush.userData.sway = true;
      bush.userData.swayPhase = i * 1.4;
      for (let k = 0; k < 3; k++) {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (k === 0 ? 0.15 : 0), 1), bushMat);
        b.position.set((k - 1) * 0.36, (k === 0 ? 0.12 : 0), (k % 2) * 0.18);
        b.castShadow = true;
        b.receiveShadow = true;
        bush.add(b);
      }
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), stdMat(flowerCols[i % flowerCols.length], { roughness: 0.6 }));
      fl.position.set(0.18, 0.42, 0.26);
      bush.add(fl);
      group.add(bush);
    });
  }

  // Room foundation plinth (stone in realistic mode)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM_W + 0.8, 0.36, ROOM_D + 0.8),
    real
      ? stdMat('#c4bbb0', { kind: 'stone', repeat: [3.5, 1.0], roughness: 0.85 })
      : stdMat(trimColor, { roughness: 0.55 })
  );
  plinth.position.y = -0.18;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Cozy hardwood floor (raycast target!)
  const floorMat = stdMat('#d8b07b', { kind: 'wood', varnished: true, repeat: [2.8, 2.2], roughness: 0.55, map: woodTexture('#f0cfa0', '#d8b07b') });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.14, ROOM_D), floorMat);
  floor.position.y = -0.05;
  floor.receiveShadow = true;
  floor.name = 'house-floor';
  group.add(floor);

  // Subtle floor grid guide lines (cleanly hidden in Realistic Mode so hardwood planks shine!)
  const gridGroup = new THREE.Group();
  gridGroup.visible = !real;
  const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2 });
  for (let c = 1; c < ROOM_COLS; c++) {
    const x = -ROOM_W / 2 + c * CELL_W;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, ROOM_D - 0.1), lineMat);
    bar.position.set(x, 0.025, 0);
    gridGroup.add(bar);
  }
  for (let r = 1; r < ROOM_ROWS; r++) {
    const z = -ROOM_D / 2 + r * CELL_D;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.1, 0.01, 0.03), lineMat);
    bar.position.set(0, 0.025, z);
    gridGroup.add(bar);
  }
  group.add(gridGroup);

  // Cutaway walls (back + left + right) so orbiting front & sides always shows inside cleanly
  const wallH = 3.15;
  const wallT = 0.28;
  const wallMat = real
    ? stdMat(wallColor, { kind: 'plaster', roughness: 0.85 })
    : stdMat('#ffffff', { roughness: 0.72, map: wallpaperTexture(wallColor) });
  const trimMat = stdMat(trimColor, { kind: house.style === 'castle' ? 'stone' : 'roof', repeat: [3, 1.2], roughness: 0.48 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + wallT * 2, wallH, wallT), wallMat);
  backWall.position.set(0, wallH / 2, -ROOM_D / 2 - wallT / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, ROOM_D + wallT), wallMat);
  leftWall.position.set(-ROOM_W / 2 - wallT / 2, wallH / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH * 0.42, ROOM_D + wallT), wallMat);
  rightWall.position.set(ROOM_W / 2 + wallT / 2, wallH * 0.21, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;

  group.add(backWall, leftWall, rightWall);

  // Style-specific roof crown / trim accent along top of back wall
  const style = house.style || 'cottage';
  const beam = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.9, 0.26, 0.52), trimMat);
  beam.position.set(0, wallH + 0.12, -ROOM_D / 2 - 0.14);
  beam.castShadow = true;
  group.add(beam);

  if (style === 'castle') {
    for (let i = -3; i <= 3; i++) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.44), trimMat);
      merlon.position.set(i * 1.25, wallH + 0.42, -ROOM_D / 2 - 0.14);
      merlon.castShadow = true;
      group.add(merlon);
    }
  } else if (style === 'candy') {
    const icings = ['#ff5d8f', '#ffe14a', '#49d6ff', '#ffffff'];
    for (let i = -4; i <= 4; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), stdMat(icings[Math.abs(i) % icings.length], { roughness: 0.35 }));
      drop.position.set(i * 0.95, wallH + 0.22, -ROOM_D / 2 + 0.05);
      group.add(drop);
    }
  } else if (style === 'cloud') {
    const puffMat = stdMat('#ffffff', { roughness: 0.85 });
    for (let i = -4; i <= 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10), puffMat);
      p.position.set(i * 1.0, wallH + 0.3, -ROOM_D / 2 - 0.12);
      group.add(p);
    }
  } else if (style === 'tree') {
    const leafMat = stdMat('#43b862', { roughness: 0.65 });
    for (let i = -3; i <= 3; i++) {
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), leafMat);
      canopy.position.set(i * 1.35, wallH + 0.55 + (Math.abs(i) % 2) * 0.25, -ROOM_D / 2 - 0.35);
      canopy.castShadow = true;
      group.add(canopy);
    }
  } else if (style === 'ship') {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 10), stdMat('#8d5b34', { roughness: 0.6 }));
    mast.position.set(0, wallH + 1.0, -ROOM_D / 2 - 0.2);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 0.08), stdMat('#fffdf8', { roughness: 0.6 }));
    sail.position.set(0, wallH + 1.35, -ROOM_D / 2 - 0.1);
    group.add(mast, sail);
  } else {
    // Cottage uniform pitched roof cap + cute chimney
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, ROOM_W + 0.9, 3), trimMat);
    eave.rotation.z = Math.PI / 2;
    eave.rotation.x = Math.PI / 6;
    eave.scale.set(0.62, 1, 0.72);
    eave.position.set(0, wallH + 0.54, -ROOM_D / 2 - 0.15);
    eave.castShadow = true;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.95, 0.65), stdMat('#b5644a', { kind: 'brick', repeat: [1, 1.4], roughness: 0.75 }));
    chimney.position.set(2.6, wallH + 0.92, -ROOM_D / 2 - 0.25);
    chimney.castShadow = true;
    group.add(eave, chimney);
  }

  // Place furniture items
  const furnitureMeshes = [];
  const items = house.items || [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const spot = cellCenter(item.c, item.r);
    const piece = createFurniture3D(item.kind, trimColor);
    piece.position.set(spot.x, 0.02, spot.z);
    piece.rotation.y = ((item.rot || 0) % 4) * (Math.PI / 2);
    piece.userData.itemRef = item;
    piece.userData.isPopping = popKey && popKey === `${item.c}:${item.r}:${item.kind}`;
    if (piece.userData.isPopping) {
      piece.scale.setScalar(0.05);
      piece.userData.popAge = 0;
    }
    if (selectedItem && selectedItem === item) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.84, 0.98, 28),
        new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.035;
      piece.add(ring);
    }
    if (real && item.kind !== 'rug' && item.kind !== 'window' && item.kind !== 'art') {
      const fShadow = createContactShadow(item.kind === 'bed' || item.kind === 'couch' ? 0.92 : 0.52, 0.55);
      fShadow.position.y = 0.008;
      piece.add(fShadow);
    }
    furnitureMeshes.push(piece);
    group.add(piece);
  }

  // Place invited 3D avatar guests inside the room
  const guestAvatars = [];
  const guestIds = house.guests || [];
  const guestSpots = [
    [-2.5, 1.8, 0.35],
    [2.4, 1.7, -0.45],
    [0.0, 2.0, 0.05],
    [-1.2, 0.2, 0.2]
  ];
  for (let i = 0; i < guestIds.length && i < 4; i++) {
    const found = (avatars || []).find((a) => a.id === guestIds[i]);
    if (!found) continue;
    const ava = createAvatar3D(found, { noPet: i > 0 });
    const [gx, gz, gry] = guestSpots[i];
    ava.position.set(gx, 0.02, gz);
    ava.rotation.y = gry;
    ava.scale.setScalar(0.92);
    guestAvatars.push(ava);
    group.add(ava);
  }

  // Hover highlight tile mesh (hidden until pointer moves in place mode)
  const hoverTile = new THREE.Mesh(
    new THREE.PlaneGeometry(CELL_W - 0.14, CELL_D - 0.14),
    new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.32, side: THREE.DoubleSide })
  );
  hoverTile.rotation.x = -Math.PI / 2;
  hoverTile.position.y = 0.032;
  hoverTile.visible = false;
  group.add(hoverTile);

  return {
    group,
    floor,
    hoverTile,
    furnitureMeshes,
    guestAvatars
  };
}
