/* Lush walkable 3D floating-island / mini-planet builder for all 7 biomes.
 * Automatically renders with high-res PBR materials, animated GLSL water & wind-swaying trees in Realistic Mode,
 * and vibrant stylized toybox shading in Classic Mode. */
import * as THREE from '../vendor/three.module.min.js';
import { stdMat, biomeGroundTexture, isRealistic, createNaturalTree, getSkyPalette } from './materials.js';
import { createRealisticWaterMaterial, createContactShadow } from './pbr.js';
import { createAvatar3D } from './avatar3d.js';
import { createExteriorHouse3D } from './furniture3d.js';

export const PLANET_RADIUS = 9.2;

function spotToXZ(spot, radius, zBias) {
  if (spot && typeof spot.x === 'number' && typeof spot.z === 'number') {
    return { x: spot.x, z: spot.z };
  }
  const t = Math.max(0, Math.min(1, Number(spot && spot.t) || 0.5));
  const angle = -Math.PI * 0.72 + t * Math.PI * 1.44;
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius * 0.72 + zBias
  };
}

function addCandyProps(group) {
  const real = isRealistic();
  const lollipopColors = ['#ff5d8f', '#49d6ff', '#ffe14a', '#a97bff', '#6ee798'];
  const spots = [[-6.8, -3.5], [6.6, -4.1], [-7.2, 2.8], [7.0, 2.4], [-3.2, -6.8], [3.6, -6.5]];
  spots.forEach(([x, z], i) => {
    const lolli = new THREE.Group();
    lolli.position.set(x, 0, z);
    lolli.rotation.y = Math.atan2(-x, -z);
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.9, 10),
      stdMat('#f5f0e6', { kind: real ? 'plaster' : '', roughness: 0.4 })
    );
    stick.position.y = 0.95;
    stick.castShadow = true;
    const candy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 0.28, 24),
      stdMat(lollipopColors[i % lollipopColors.length], { kind: 'candy', roughness: 0.18 })
    );
    candy.rotation.x = Math.PI / 2;
    candy.position.y = 2.15;
    candy.castShadow = true;
    const swirlF = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.075, 10, 22),
      stdMat('#ffffff', { kind: 'candy', roughness: 0.2 })
    );
    swirlF.position.set(0, 2.15, 0.14);
    const swirlB = swirlF.clone();
    swirlB.position.z = -0.14;
    lolli.add(stick, candy, swirlF, swirlB);
    if (real) {
      lolli.add(createContactShadow(0.65, 0.52));
    }
    group.add(lolli);
  });
  const gums = [[-5.0, -5.8, '#ff7ab8'], [5.2, -5.2, '#ffe14a'], [-5.4, 5.4, '#8de4ff'], [4.8, 5.8, '#b58cff']];
  for (const [gx, gz, col] of gums) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      stdMat(col, { kind: 'candy', roughness: 0.2 })
    );
    dome.position.set(gx, -0.05, gz);
    dome.castShadow = true;
    dome.receiveShadow = true;
    group.add(dome);
    if (real) {
      const sh = createContactShadow(1.2, 0.5);
      sh.position.set(gx, 0.014, gz);
      group.add(sh);
    }
  }
}

function addOceanProps(group) {
  const real = isRealistic();
  if (real) {
    const pal = getSkyPalette('ocean');
    const waterGeo = new THREE.RingGeometry(8.5, 13.6, 56, 8);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = createRealisticWaterMaterial({
      shallow: '#1b8ea6',
      deep: '#083a5c',
      sky: pal.mid,
      sun: pal.sun,
      foam: '#f5fbff',
      innerR: PLANET_RADIUS - 0.15,
      opacity: 0.94,
      sunDir: new THREE.Vector3(...(pal.sunDir || [0.56, 0.52, 0.64]))
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = -0.2;
    water.userData.isWater = true;
    water.userData.isShaderWater = true;
    group.add(water);
  } else {
    const waterMat = stdMat('#2ec4ff', {
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.84,
      emissive: '#0c7cd5',
      emissiveIntensity: 0.18
    });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 11.4, 0.55, 42), waterMat);
    water.position.y = -0.35;
    water.receiveShadow = true;
    water.userData.isWater = true;
    group.add(water);

    const foam = new THREE.Mesh(
      new THREE.TorusGeometry(9.35, 0.22, 10, 48),
      stdMat('#e8fbff', { roughness: 0.4, transparent: true, opacity: 0.82 })
    );
    foam.rotation.x = Math.PI / 2;
    foam.position.y = 0.02;
    foam.userData.isFoam = true;
    group.add(foam);
  }

  // Palm trees with barked curved trunks & swaying fronds
  const palms = [[-6.5, -3.8], [6.4, -4.4], [-6.8, 3.6], [6.7, 3.0]];
  const trunkMat = stdMat('#8a623c', { kind: 'bark', roughness: 0.85 });
  const frondMat = stdMat('#3c8a45', { kind: 'leaf', roughness: 0.62 });
  palms.forEach(([px, pz], idx) => {
    const tree = new THREE.Group();
    tree.position.set(px, 0, pz);
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.18 - s * 0.015, 0.22 - s * 0.015, 0.58, 10), trunkMat);
      seg.position.set(s * 0.07, 0.28 + s * 0.52, 0);
      seg.rotation.z = -0.14;
      seg.castShadow = true;
      tree.add(seg);
    }
    const crown = new THREE.Group();
    if (real) { crown.userData.sway = true; crown.userData.swayPhase = idx * 1.3; }
    crown.position.set(0.32, 2.75, 0);
    for (let f = 0; f < (real ? 7 : 6); f++) {
      const a = (f / (real ? 7 : 6)) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), frondMat);
      frond.scale.set(2.25, 0.2, 0.62);
      frond.position.set(Math.cos(a) * 0.85, (f % 2) * 0.08, Math.sin(a) * 0.85);
      frond.rotation.y = -a;
      frond.rotation.z = -0.34;
      frond.castShadow = true;
      crown.add(frond);
    }
    if (real) {
      const cocoMat = stdMat('#5c3d22', { kind: 'bark' });
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2;
        const coco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), cocoMat);
        coco.position.set(Math.cos(ca) * 0.2, -0.16, Math.sin(ca) * 0.2);
        crown.add(coco);
      }
      tree.add(createContactShadow(0.95, 0.52));
    }
    tree.add(crown);
    group.add(tree);
  });

  // Coral & starfish on the wet sand
  const starfish = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), stdMat('#e06854', { kind: real ? 'stone' : '', roughness: 0.55 }));
  starfish.scale.set(1.2, 0.28, 1.2);
  starfish.position.set(-4.2, 0.08, 6.2);
  group.add(starfish);
}

function addCrystalProps(group) {
  const real = isRealistic();
  const colors = ['#74f9ff', '#d59bff', '#ff8ad4', '#6d4aff'];
  const spots = [[-6.8, -3.4, 2.6], [6.8, -3.8, 2.9], [-7.0, 3.2, 2.2], [6.5, 3.6, 2.5], [0, -7.2, 3.1], [-3.8, 6.5, 1.9]];
  spots.forEach(([x, z, h], i) => {
    const col = colors[i % colors.length];
    const mat = stdMat(col, {
      kind: 'crystal',
      roughness: 0.1,
      metalness: 0.16,
      emissive: col,
      emissiveIntensity: real ? 0.42 : 0.35,
      transparent: true,
      opacity: real ? 0.88 : 0.92
    });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, h, 6), mat);
    spire.position.set(x, h / 2 - 0.1, z);
    spire.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    spire.castShadow = true;
    const sub = new THREE.Mesh(new THREE.ConeGeometry(0.32, h * 0.58, 6), mat);
    sub.position.set(x + 0.45, h * 0.26, z + 0.25);
    sub.rotation.z = -0.32;
    sub.castShadow = true;
    group.add(spire, sub);
    if (real) {
      const sh = createContactShadow(1.0, 0.52);
      sh.position.set(x + 0.1, 0.015, z + 0.05);
      group.add(sh);
    }
  });
}

function addForestProps(group) {
  const real = isRealistic();
  const trees = [[-6.8, -3.6], [6.6, -4.0], [-7.1, 3.0], [6.9, 2.8], [-3.0, -7.0], [3.2, -6.8]];
  if (real) {
    trees.forEach(([x, z], i) => {
      const tree = createNaturalTree(i % 2 === 0 ? 'pine' : 'oak', 0.98 + (i % 3) * 0.1, i + 1);
      tree.position.set(x, 0, z);
      group.add(tree);
      const sh = createContactShadow(1.25, 0.58);
      sh.position.set(x, 0.015, z);
      group.add(sh);
    });
    // Mossy boulders & soft fern bushes
    const rockMat = stdMat('#87857c', { kind: 'stone', repeat: [1.5, 1.5] });
    [[-5.0, -5.8, 0.6], [5.4, -5.4, 0.48], [4.5, 5.6, 0.52]].forEach(([rx, rz, r], i) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), rockMat);
      rock.scale.set(1.25, 0.72, 1.05);
      rock.position.set(rx, r * 0.35, rz);
      rock.rotation.set(i * 0.5, i * 1.1, 0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    });
  } else {
    const trunkMat = stdMat('#8d5b34', { roughness: 0.78 });
    const pineMat = stdMat('#2f9e57', { roughness: 0.65 });
    const oakMat = stdMat('#58c96b', { roughness: 0.62 });
    trees.forEach(([x, z], i) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.3, 10), trunkMat);
      trunk.position.set(x, 0.65, z);
      trunk.castShadow = true;
      group.add(trunk);
      if (i % 2 === 0) {
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.6, 12), pineMat);
        c1.position.set(x, 1.75, z);
        c1.castShadow = true;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.3, 12), oakMat);
        c2.position.set(x, 2.65, z);
        c2.castShadow = true;
        group.add(c1, c2);
      } else {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 14), oakMat);
        puff.position.set(x, 2.05, z);
        puff.castShadow = true;
        group.add(puff);
      }
    });
  }
  // Red toadstool mushrooms
  const mush = [[-5.2, 5.2], [5.4, 5.0], [-4.8, -5.6]];
  for (const [mx, mz] of mush) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 10), stdMat('#f0ead8', { kind: real ? 'plaster' : '', roughness: 0.7 }));
    stem.position.set(mx, 0.22, mz);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), stdMat('#cc424e', { kind: real ? 'fabric' : '', roughness: 0.5 }));
    cap.position.set(mx, 0.44, mz);
    cap.castShadow = true;
    group.add(stem, cap);
  }
}

function addDesertProps(group) {
  const real = isRealistic();
  const cactusMat = stdMat('#41874a', { kind: 'leaf', roughness: 0.72 });
  const spots = [[-6.8, -3.4], [6.6, -4.1], [-6.6, 3.8], [6.9, 2.6]];
  for (const [cx, cz] of spots) {
    const main = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.5, 8, 12), cactusMat);
    main.position.set(cx, 0.95, cz);
    main.castShadow = true;
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 6, 10), cactusMat);
    armL.position.set(cx - 0.42, 1.15, cz);
    armL.rotation.z = 0.55;
    armL.castShadow = true;
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.48, 6, 10), cactusMat);
    armR.position.set(cx + 0.4, 0.95, cz);
    armR.rotation.z = -0.55;
    armR.castShadow = true;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), stdMat('#e66088', { roughness: 0.45 }));
    bloom.position.set(cx, 1.98, cz);
    group.add(main, armL, armR, bloom);
    if (real) {
      const sh = createContactShadow(0.75, 0.5);
      sh.position.set(cx, 0.014, cz);
      group.add(sh);
    }
  }
  if (real) {
    const pal = getSkyPalette('desert');
    const pondGeo = new THREE.CircleGeometry(1.78, 32);
    pondGeo.rotateX(-Math.PI / 2);
    const pond = new THREE.Mesh(pondGeo, createRealisticWaterMaterial({
      shallow: '#35a9ba',
      deep: '#1a6882',
      sky: pal.mid,
      sun: pal.sun,
      innerR: 0.0,
      opacity: 0.9,
      sunDir: new THREE.Vector3(...(pal.sunDir || [0.62, 0.36, 0.7]))
    }));
    pond.position.set(3.8, 0.04, 5.2);
    pond.userData.isWater = true;
    pond.userData.isShaderWater = true;
    group.add(pond);
  } else {
    const pond = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.7, 0.08, 24),
      stdMat('#39d0ff', { roughness: 0.15, emissive: '#0c7cd5', emissiveIntensity: 0.2 })
    );
    pond.position.set(3.8, 0.02, 5.2);
    pond.userData.isWater = true;
    group.add(pond);
  }
}

function addCloudProps(group) {
  const real = isRealistic();
  const puffMat = stdMat('#ffffff', { kind: real ? 'fabric' : '', roughness: 0.92 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(1.45 + (i % 3) * 0.35, 16, 12), puffMat);
    p.position.set(Math.cos(a) * 8.6, -0.35 + (i % 2) * 0.25, Math.sin(a) * 8.6);
    p.receiveShadow = true;
    group.add(p);
  }
  const rainbowColors = ['#ff5d8f', '#ff9b54', '#ffe14a', '#57d678', '#49d6ff', '#a97bff'];
  rainbowColors.forEach((col, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(6.8 - i * 0.28, 0.15, 10, 40, Math.PI),
      stdMat(col, { roughness: 0.35, emissive: col, emissiveIntensity: real ? 0.22 : 0.18, transparent: real, opacity: real ? 0.68 : 1 })
    );
    arc.position.set(0, 0.1, -5.6);
    group.add(arc);
  });
}

function addGalaxyProps(group) {
  const real = isRealistic();
  const colors = ['#ff74d4', '#49d6ff', '#ffe14a', '#a97bff'];
  const spots = [[-6.8, -3.5], [6.6, -3.8], [-6.9, 3.3], [6.8, 2.9], [-2.5, -7.2], [3.1, -6.9]];
  spots.forEach(([x, z], i) => {
    const col = colors[i % colors.length];
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 1.1, 10),
      stdMat('#b8aed8', { kind: real ? 'stone' : '', roughness: 0.6 })
    );
    stem.position.set(x, 0.55, z);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      stdMat(col, { kind: real ? 'crystal' : '', roughness: 0.22, emissive: col, emissiveIntensity: real ? 0.72 : 0.55 })
    );
    cap.position.set(x, 1.05, z);
    cap.castShadow = true;
    group.add(stem, cap);
  });
}

export function buildPlanetDiorama(planet, allHouses, allAvatars, armedTarget) {
  const group = new THREE.Group();
  const real = isRealistic();
  const biome = planet.biome || 'candy';
  const cat = window.AUCatalog;
  const biomeInfo = (cat && cat.byId(cat.biomes, biome)) || { ground: '#57c268', deep: '#2f8f45', accent: '#ffe14a' };

  // Main walkable circular island top (raycast target!)
  const groundMat = real
    ? stdMat('#ffffff', { kind: 'biome', biome })
    : stdMat('#ffffff', {
        roughness: biome === 'crystal' ? 0.35 : 0.78,
        metalness: biome === 'crystal' ? 0.12 : 0.02,
        map: biomeGroundTexture(biome)
      });
  const surface = new THREE.Mesh(new THREE.CylinderGeometry(PLANET_RADIUS, PLANET_RADIUS * 0.94, 1.1, 48), groundMat);
  surface.position.y = -0.55;
  surface.receiveShadow = true;
  surface.name = 'planet-ground';
  group.add(surface);

  // Floating underside tapered cliff rock base
  const underMat = stdMat(
    real ? (biome === 'desert' ? '#9e6c45' : biome === 'candy' ? '#c9729a' : biome === 'galaxy' ? '#2c2648' : '#78726a') : (biomeInfo.deep || '#3d22a8'),
    { kind: real ? 'stone' : '', repeat: [4, 1.5], roughness: 0.9 }
  );
  const under1 = new THREE.Mesh(new THREE.CylinderGeometry(PLANET_RADIUS * 0.92, PLANET_RADIUS * 0.55, 2.8, 28), underMat);
  under1.position.y = -2.45;
  const under2 = new THREE.Mesh(new THREE.ConeGeometry(PLANET_RADIUS * 0.55, 3.2, 20), underMat);
  under2.rotation.x = Math.PI;
  under2.position.y = -5.4;
  group.add(under1, under2);

  if (biome === 'candy') addCandyProps(group);
  else if (biome === 'ocean') addOceanProps(group);
  else if (biome === 'crystal') addCrystalProps(group);
  else if (biome === 'forest') addForestProps(group);
  else if (biome === 'desert') addDesertProps(group);
  else if (biome === 'cloud') addCloudProps(group);
  else if (biome === 'galaxy') addGalaxyProps(group);

  // Spinning Planetary Rings
  let ringGroup = null;
  if (planet.rings) {
    ringGroup = new THREE.Group();
    const ringMat = stdMat(biomeInfo.accent || '#ffe14a', {
      kind: real ? 'crystal' : '',
      roughness: real ? 0.28 : 0.25,
      emissive: biomeInfo.accent || '#ffe14a',
      emissiveIntensity: real ? 0.14 : 0.25,
      transparent: true,
      opacity: real ? 0.48 : 0.62,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(12.2, 15.6, 64), ringMat);
    ring.rotation.x = Math.PI / 2;
    ringGroup.add(ring);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 12.8 + (i % 3) * 1.1;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        stdMat('#f7f4ec', { kind: real ? 'stone' : 'gem', roughness: 0.22, emissive: '#ffe14a', emissiveIntensity: real ? 0.22 : 0.45 })
      );
      gem.position.set(Math.cos(a) * r, (i % 2 - 0.5) * 0.25, Math.sin(a) * r);
      ringGroup.add(gem);
    }
    ringGroup.rotation.z = 0.22;
    ringGroup.rotation.x = 0.14;
    ringGroup.position.y = -0.8;
    group.add(ringGroup);
  }

  // Atmospheric Glow halo
  if (planet.glow) {
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(PLANET_RADIUS - 0.2, PLANET_RADIUS + 1.15, 56),
      new THREE.MeshBasicMaterial({ color: biomeInfo.accent || '#ffe14a', transparent: true, opacity: real ? 0.14 : 0.25, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.05;
    group.add(glow);
  }

  // Orbiting Moons (0..3) — cratered regolith in Realistic Mode!
  const moons = [];
  const moonCount = Math.max(0, Math.min(3, Number(planet.moons) || 0));
  const moonColors = ['#e8e2d5', '#cddbe8', '#e3d0dc'];
  for (let m = 0; m < moonCount; m++) {
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.85 - m * 0.12, 24, 18),
      stdMat(moonColors[m % moonColors.length], { kind: real ? 'moon' : '', roughness: 0.85, emissive: moonColors[m % moonColors.length], emissiveIntensity: real ? 0.08 : 0.22 })
    );
    moon.userData.orbitR = 13.8 + m * 2.2;
    moon.userData.orbitSpeed = 0.28 - m * 0.06;
    moon.userData.orbitPhase = m * 2.1;
    moon.userData.orbitY = 4.4 + m * 1.4;
    group.add(moon);
    moons.push(moon);
  }

  // Placed custom 3D Houses on the planet
  const placedHouses = [];
  const houseColliders = [];
  const pHouses = planet.houses || [];
  for (let i = 0; i < pHouses.length; i++) {
    const spot = pHouses[i];
    const hData = (allHouses || []).find((h) => h.id === spot.id);
    if (!hData) continue;
    const pos = spotToXZ(spot, 4.6, -1.6);
    const model = createExteriorHouse3D(hData, 1.05);
    model.position.set(pos.x, 0, pos.z);
    model.rotation.y = Math.atan2(-pos.x, -pos.z);
    model.userData.houseId = hData.id;
    model.userData.spot = spot;
    if (armedTarget && armedTarget.kind === 'house' && armedTarget.id === hData.id) {
      const sel = new THREE.Mesh(
        new THREE.RingGeometry(1.55, 1.78, 28),
        new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide })
      );
      sel.rotation.x = -Math.PI / 2;
      sel.position.y = 0.06;
      model.add(sel);
    }
    group.add(model);
    placedHouses.push(model);
    houseColliders.push({ x: pos.x, z: pos.z, r: 1.5, top: 2.0 });
  }

  // Placed custom 3D People on the planet
  const placedPeople = [];
  const pPeople = planet.people || [];
  for (let i = 0; i < pPeople.length; i++) {
    const spot = pPeople[i];
    const aData = (allAvatars || []).find((a) => a.id === spot.id);
    if (!aData) continue;
    const pos = spotToXZ(spot, 3.6, 2.0);
    const model = createAvatar3D(aData);
    model.position.set(pos.x, 0, pos.z);
    model.rotation.y = Math.atan2(-pos.x, 5 - pos.z);
    model.userData.avatarId = aData.id;
    model.userData.spot = spot;
    if (armedTarget && armedTarget.kind === 'person' && armedTarget.id === aData.id) {
      const sel = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 0.92, 24),
        new THREE.MeshBasicMaterial({ color: '#ffe14a', side: THREE.DoubleSide })
      );
      sel.rotation.x = -Math.PI / 2;
      sel.position.y = 0.05;
      model.add(sel);
    }
    group.add(model);
    placedPeople.push(model);
  }

  return {
    group,
    surface,
    ringGroup,
    moons,
    placedHouses,
    placedPeople,
    houseColliders
  };
}
