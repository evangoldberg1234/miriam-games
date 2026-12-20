/* Playable 3D Mini-Games: Star Dash, Cloud Hopper (Obby), and 3D Maze Run. */
import * as THREE from '../vendor/three.module.min.js';
import { stdMat, biomeGroundTexture, isRealistic } from './materials.js';
import { createAvatar3D, animateAvatar3D, triggerAvatarEmote } from './avatar3d.js';
import { buildPlanetDiorama } from './planet3d.js';

function lookupColor(listName, id, fallback) {
  const cat = window.AUCatalog;
  if (cat && cat[listName]) {
    const found = cat.byId(cat[listName], id);
    if (found && found.color) return found.color;
  }
  return fallback;
}

function makeTreatMesh(kind) {
  const color = lookupColor('treats', kind, '#ffe14a');
  const matKind = kind === 'gem' ? 'gem' : kind === 'candy' ? 'candy' : kind === 'coin' || kind === 'star' ? 'gold' : '';
  const mat = stdMat(color, { kind: matKind, roughness: 0.18, metalness: kind === 'coin' || kind === 'star' ? 0.8 : 0.15, emissive: color, emissiveIntensity: 0.38 });
  const g = new THREE.Group();
  if (kind === 'gem') {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat);
    gem.scale.set(0.85, 1.25, 0.85);
    g.add(gem);
  } else if (kind === 'candy') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mat);
    body.scale.set(1.25, 0.88, 0.88);
    const wrapMat = stdMat('#ffffff', { roughness: 0.35 });
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 6), wrapMat);
      w.rotation.z = s * Math.PI / 2;
      w.position.x = s * 0.44;
      g.add(w);
    }
    g.add(body);
  } else if (kind === 'flower') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat);
      p.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0);
      g.add(p);
    }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), stdMat('#ffe14a', { roughness: 0.25, emissive: '#ffaa00', emissiveIntensity: 0.35 }));
    g.add(c);
  } else if (kind === 'coin') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 20), mat);
    disc.rotation.x = Math.PI / 2;
    g.add(disc);
  } else {
    // 3D Star
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 0.46 : 0.22;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    geo.center();
    g.add(new THREE.Mesh(geo, mat));
  }
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.52, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.52;
  g.add(halo);
  return g;
}

function makeHazardMesh(kind) {
  const g = new THREE.Group();
  if (kind === 'comet') {
    const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), stdMat('#ff6b35', { roughness: 0.35, emissive: '#ff3d00', emissiveIntensity: 0.45 }));
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 10), stdMat('#ffe14a', { roughness: 0.3, transparent: true, opacity: 0.75 }));
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.55;
    g.add(orb, tail);
  } else if (kind === 'spike') {
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), stdMat('#5d3fd3', { roughness: 0.35 }));
    g.add(base);
    const spikeMat = stdMat('#ff477e', { roughness: 0.25, emissive: '#ff477e', emissiveIntensity: 0.3 });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), spikeMat);
      const a = (i / 6) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.32, 0.08, Math.sin(a) * 0.32);
      s.rotation.z = -Math.cos(a) * 1.1;
      s.rotation.x = Math.sin(a) * 1.1;
      g.add(s);
    }
  } else if (kind === 'storm') {
    const cloudMat = stdMat('#4d5a7c', { roughness: 0.7 });
    for (const [x, y, z, r] of [[0, 0.2, 0, 0.42], [-0.34, 0.14, 0, 0.3], [0.34, 0.14, 0, 0.3]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      m.position.set(x, y, z);
      g.add(m);
    }
    const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 4), stdMat('#ffe14a', { roughness: 0.2, emissive: '#ffe14a', emissiveIntensity: 0.7 }));
    bolt.rotation.x = Math.PI;
    bolt.position.y = -0.18;
    g.add(bolt);
  } else if (kind === 'cactus') {
    const cMat = stdMat('#2c8c4b', { roughness: 0.6 });
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 8, 10), cMat);
    stem.position.y = 0.2;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 6, 8), cMat);
    arm.position.set(0.3, 0.3, 0);
    arm.rotation.z = -0.6;
    g.add(stem, arm);
  } else {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), stdMat('#727996', { kind: 'stone', roughness: 0.85 }));
    rock.scale.set(1.1, 0.9, 1.0);
    g.add(rock);
  }
  g.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  return g;
}

function makeGoalFlag() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.8, 10), stdMat('#ffe14a', { roughness: 0.25, metalness: 0.45 }));
  pole.position.y = 1.4;
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.06), stdMat('#ff5d8f', { roughness: 0.35, emissive: '#ff5d8f', emissiveIntensity: 0.25 }));
  flag.position.set(0.56, 2.38, 0);
  const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), stdMat('#ffe14a', { roughness: 0.2, emissive: '#ffe14a', emissiveIntensity: 0.5 }));
  topOrb.position.y = 2.86;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.0, 0.14, 24),
    stdMat('#ffe14a', { roughness: 0.25, emissive: '#ffb703', emissiveIntensity: 0.35 })
  );
  pad.position.y = 0.07;
  g.add(pole, flag, topOrb, pad);
  g.userData.flag = flag;
  return g;
}

export class MiniGame3D {
  constructor(spec, avatarData, planetData, allHouses, allAvatars, particles, callbacks) {
    this.spec = spec;
    this.template = spec.template || 'star';
    this.target = Math.max(3, Math.min(20, Number(spec.target) || 8));
    this.speedId = spec.speed || 'medium';
    this.speedMul = this.speedId === 'slow' ? 0.78 : this.speedId === 'fast' ? 1.32 : 1.0;
    this.particles = particles;
    this.callbacks = callbacks || {};

    this.group = new THREE.Group();
    this.score = 0;
    this.hearts = 3;
    this.elapsed = 0;
    this.invuln = 0;
    this.finished = false;
    this.won = false;
    this.coyote = 0;
    this.jumpBuffer = 0;

    this.player = createAvatar3D(avatarData || {}, { noPet: false });
    this.playerPos = new THREE.Vector3(0, 0, 3);
    this.playerVel = new THREE.Vector3(0, 0, 0);
    this.playerYaw = Math.PI;
    this.grounded = true;
    this.checkpoint = new THREE.Vector3(0, 0, 3);

    this.treats = [];
    this.hazards = [];
    this.platforms = [];
    this.mazeWalls = [];
    this.goal = null;
    this.planetExtras = null;

    this.group.add(this.player);

    if (this.template === 'sky') {
      this._buildCloudHopper(planetData);
    } else if (this.template === 'maze') {
      this._buildMazeRun(planetData);
    } else {
      this._buildStarDash(planetData, allHouses, allAvatars);
    }

    this.player.position.copy(this.playerPos);
    this.player.rotation.y = this.playerYaw;
    this._emitHud();
  }

  _buildStarDash(planetData, allHouses, allAvatars) {
    const heroId = this.spec.avatarId;
    const cleanPlanet = Object.assign({}, planetData || { biome: 'candy', rings: true, moons: 1, glow: true });
    if (Array.isArray(cleanPlanet.people) && heroId) {
      cleanPlanet.people = cleanPlanet.people.filter((p) => p.id !== heroId);
    }
    const diorama = buildPlanetDiorama(cleanPlanet, allHouses, allAvatars, null);
    this.group.add(diorama.group);
    this.planetExtras = diorama;
    this.arenaRadius = 8.4;

    this.playerPos.set(0, 0, 5.2);
    this.checkpoint.copy(this.playerPos);
    this.playerYaw = Math.PI;

    // Spawn treats in inviting circular & inner patterns
    for (let i = 0; i < this.target; i++) {
      const a = (i / this.target) * Math.PI * 2 + 0.3;
      const r = i % 2 === 0 ? 5.6 : 2.8;
      const mesh = makeTreatMesh(this.spec.treat || 'star');
      mesh.position.set(Math.cos(a) * r, 0.72, Math.sin(a) * r);
      this.group.add(mesh);
      this.treats.push({ mesh, x: mesh.position.x, y: 0.72, z: mesh.position.z, taken: false, phase: i * 0.9 });
    }

    // Spawn patrolling 3D hazards
    const hazCount = this.speedId === 'slow' ? 2 : this.speedId === 'fast' ? 5 : 3;
    for (let i = 0; i < hazCount; i++) {
      const mesh = makeHazardMesh(this.spec.hazard || 'comet');
      const orbitR = 2.6 + (i % 3) * 1.9;
      const angle = (i / hazCount) * Math.PI * 2;
      const dir = i % 2 === 0 ? 1 : -1;
      mesh.position.set(Math.cos(angle) * orbitR, 0.55, Math.sin(angle) * orbitR);
      this.group.add(mesh);
      this.hazards.push({ mesh, orbitR, angle, dir, speed: (0.7 + i * 0.14) * this.speedMul, mode: 'orbit' });
    }
  }

  _buildCloudHopper(planetData) {
    const biome = (planetData && planetData.biome) || 'cloud';
    const colors = ['#ffffff', '#ffe0f2', '#d7f3ff', '#fff3b8', '#e5d8ff', '#d4f9df'];

    // Start island cloud
    const addPlatform = (x, y, z, rx, rz, color, opts = {}) => {
      const pGroup = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(rx, rx * 0.88, 0.55, 22),
        stdMat(color, { roughness: 0.72 })
      );
      top.scale.set(1, 1, rz / rx);
      top.position.y = -0.28;
      top.receiveShadow = true;
      top.castShadow = true;
      pGroup.add(top);
      // Fluffy cloud puffs around rim
      const puffMat = stdMat('#ffffff', { roughness: 0.88 });
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(rx * 0.36, 10, 8), puffMat);
        puff.position.set(Math.cos(a) * rx * 0.72, -0.35, Math.sin(a) * rz * 0.72);
        pGroup.add(puff);
      }
      pGroup.position.set(x, y, z);
      this.group.add(pGroup);
      const plat = {
        group: pGroup,
        baseX: x,
        baseY: y,
        baseZ: z,
        x, y, z,
        rx, rz,
        moveAmp: opts.moveAmp || 0,
        moveSpeed: opts.moveSpeed || 1,
        phase: opts.phase || 0,
        isCheckpoint: !!opts.checkpoint
      };
      this.platforms.push(plat);
      return plat;
    };

    addPlatform(0, 0, 0, 2.5, 2.5, '#ffffff', { checkpoint: true });
    this.playerPos.set(0, 0.05, 0);
    this.checkpoint.set(0, 0.15, 0);
    this.playerYaw = Math.PI;

    const steps = Math.max(8, this.target + 2);
    let curX = 0;
    let curY = 0;
    let curZ = 0;

    for (let i = 1; i <= steps; i++) {
      const sway = Math.sin(i * 1.1) * 2.1;
      curX = sway;
      curY += 0.42;
      curZ -= 3.55;
      const isCheck = i === Math.floor(steps / 2);
      const moveAmp = !isCheck && i > 2 && i % 3 === 0 ? 1.15 : 0;
      const plat = addPlatform(
        curX,
        curY,
        curZ,
        isCheck ? 2.2 : 1.72,
        isCheck ? 2.2 : 1.68,
        colors[i % colors.length],
        { moveAmp, moveSpeed: 1.05 * this.speedMul, phase: i * 1.3, checkpoint: isCheck }
      );

      if (i <= this.target) {
        const mesh = makeTreatMesh(this.spec.treat || 'star');
        mesh.position.set(curX, curY + 0.88, curZ);
        this.group.add(mesh);
        this.treats.push({ mesh, x: curX, y: curY + 0.88, z: curZ, taken: false, phase: i, plat });
      }

      if (i > 2 && i < steps && i % 3 === 2) {
        const haz = makeHazardMesh(this.spec.hazard || 'storm');
        haz.position.set(curX, curY + 0.65, curZ);
        this.group.add(haz);
        this.hazards.push({ mesh: haz, baseX: curX, baseY: curY + 0.65, baseZ: curZ, amp: 1.4, speed: 1.5 * this.speedMul, phase: i, mode: 'sway' });
      }
    }

    // Golden Finish Star Platform
    curX = 0;
    curY += 0.45;
    curZ -= 4.0;
    addPlatform(curX, curY, curZ, 2.8, 2.8, '#ffe78a', { checkpoint: true });
    this.goal = makeGoalFlag();
    this.goal.position.set(curX, curY, curZ);
    this.group.add(this.goal);

    // Decorative distant planet below so the sky obby feels high above her world
    const under = new THREE.Mesh(
      new THREE.SphereGeometry(14, 24, 18),
      stdMat('#ffffff', { roughness: 0.85, map: biomeGroundTexture(biome) })
    );
    under.position.set(0, -18, -14);
    this.group.add(under);
  }

  _buildMazeRun(planetData) {
    const biome = (planetData && planetData.biome) || 'forest';
    const cat = window.AUCatalog;
    const bInfo = (cat && cat.byId(cat.biomes, biome)) || { ground: '#57c268', deep: '#2f8f45', accent: '#ffe14a' };
    const size = this.speedId === 'slow' ? 5 : this.speedId === 'fast' ? 7 : 6;
    const cells = window.AUMaze ? window.AUMaze.carve(size, size) : [];
    const cellSize = 2.65;
    const half = (size * cellSize) / 2;

    // Ground slab
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(size * cellSize + 1.6, 0.7, size * cellSize + 1.6),
      isRealistic()
        ? stdMat('#ffffff', { kind: 'biome', biome })
        : stdMat('#ffffff', { roughness: 0.78, map: biomeGroundTexture(biome) })
    );
    floor.position.y = -0.35;
    floor.receiveShadow = true;
    this.group.add(floor);

    const wallMat = stdMat(bInfo.deep || '#3d22a8', { kind: isRealistic() ? 'stone' : '', repeat: [1.8, 0.8], roughness: 0.65 });
    const capMat = stdMat(bInfo.accent || '#ffe14a', { kind: isRealistic() ? 'stone' : '', repeat: [2.0, 0.4], roughness: 0.45 });
    const wallH = 1.45;
    const wallT = 0.36;

    const addWall = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
      m.position.set(x, wallH / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.14, d + 0.04), capMat);
      cap.position.set(x, wallH + 0.05, z);
      this.group.add(m, cap);
      this.mazeWalls.push({ minX: x - w / 2 - 0.34, maxX: x + w / 2 + 0.34, minZ: z - d / 2 - 0.34, maxZ: z + d / 2 + 0.34 });
    };

    const cellPos = (c, r) => ({
      x: -half + (c + 0.5) * cellSize,
      z: -half + (r + 0.5) * cellSize
    });

    // Build walls from carved maze (avoiding duplicate shared walls)
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const p = cellPos(cell.c, cell.r);
      if (cell.walls[0]) addWall(p.x, p.z - cellSize / 2, cellSize + wallT * 0.5, wallT);
      if (cell.walls[3]) addWall(p.x - cellSize / 2, p.z, wallT, cellSize + wallT * 0.5);
      if (cell.r === size - 1 && cell.walls[2]) addWall(p.x, p.z + cellSize / 2, cellSize + wallT * 0.5, wallT);
      if (cell.c === size - 1 && cell.walls[1]) addWall(p.x + cellSize / 2, p.z, wallT, cellSize + wallT * 0.5);
    }

    const start = cellPos(0, 0);
    this.playerPos.set(start.x, 0, start.z);
    this.checkpoint.copy(this.playerPos);
    this.playerYaw = 0;

    // Goal flag at opposite corner
    const end = cellPos(size - 1, size - 1);
    this.goal = makeGoalFlag();
    this.goal.position.set(end.x, 0, end.z);
    this.group.add(this.goal);

    // Distribute treats across maze cells (excluding start & end)
    const openCells = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if ((c === 0 && r === 0) || (c === size - 1 && r === size - 1)) continue;
        openCells.push(cellPos(c, r));
      }
    }
    const want = Math.min(this.target, openCells.length);
    this.target = want;
    for (let i = 0; i < want; i++) {
      const idx = Math.floor((i * openCells.length) / want);
      const spot = openCells[idx];
      const mesh = makeTreatMesh(this.spec.treat || 'gem');
      mesh.position.set(spot.x, 0.72, spot.z);
      this.group.add(mesh);
      this.treats.push({ mesh, x: spot.x, y: 0.72, z: spot.z, taken: false, phase: i });
    }
  }

  queueJump() {
    this.jumpBuffer = 0.16;
  }

  _emitHud() {
    if (this.callbacks.onHud) {
      this.callbacks.onHud({
        score: this.score,
        target: this.target,
        hearts: this.hearts,
        elapsed: this.elapsed,
        finished: this.finished,
        won: this.won,
        template: this.template
      });
    }
  }

  _finish(won) {
    if (this.finished) return;
    this.finished = true;
    this.won = !!won;
    if (won) {
      if (window.AUSfx) window.AUSfx.play('win');
      triggerAvatarEmote(this.player, 'dance');
      if (this.particles) this.particles.confetti(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z, 56);
    } else {
      if (window.AUSfx) window.AUSfx.play('bump');
    }
    this._emitHud();
    if (this.callbacks.onFinish) this.callbacks.onFinish(this.won, this.score, this.elapsed);
  }

  update(dt, time, input, cameraYaw) {
    if (this.planetExtras) {
      if (this.planetExtras.ringGroup) this.planetExtras.ringGroup.rotation.y += dt * 0.18;
      for (const m of this.planetExtras.moons || []) {
        const a = time * m.userData.orbitSpeed + m.userData.orbitPhase;
        m.position.set(Math.cos(a) * m.userData.orbitR, m.userData.orbitY + Math.sin(a * 1.5) * 0.35, Math.sin(a) * m.userData.orbitR);
      }
      for (const p of this.planetExtras.placedPeople || []) {
        animateAvatar3D(p, dt, time);
      }
    }

    if (this.goal && this.goal.userData.flag) {
      this.goal.userData.flag.rotation.y = Math.sin(time * 4.5) * 0.28;
    }

    if (this.finished) {
      animateAvatar3D(this.player, dt, time);
      return;
    }

    this.elapsed += dt;
    if (this.invuln > 0) {
      this.invuln = Math.max(0, this.invuln - dt);
      this.player.visible = Math.floor(this.invuln * 16) % 2 === 0;
    } else {
      this.player.visible = true;
    }

    // Update moving platforms (Cloud Hopper)
    for (const p of this.platforms) {
      const prevX = p.x;
      if (p.moveAmp > 0) {
        p.x = p.baseX + Math.sin(time * p.moveSpeed + p.phase) * p.moveAmp;
      }
      p.y = p.baseY + Math.sin(time * 1.8 + p.phase) * 0.08;
      p.group.position.set(p.x, p.y, p.z);
      p.dx = p.x - prevX;
    }

    // Camera-relative movement
    const ix = input.x || 0;
    const iz = input.z || 0;
    const mag = Math.min(1, Math.hypot(ix, iz));
    const moveSpeed = (this.template === 'maze' ? 5.6 : 6.4) * (0.9 + this.speedMul * 0.14);

    let vx = 0;
    let vz = 0;
    if (mag > 0.05) {
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const rx = ix * cos + iz * sin;
      const rz = -ix * sin + iz * cos;
      const len = Math.hypot(rx, rz) || 1;
      vx = (rx / len) * mag * moveSpeed;
      vz = (rz / len) * mag * moveSpeed;
      const targetYaw = Math.atan2(vx, vz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 12);
    }

    // Jump with coyote time & jump buffer
    if (this.grounded) this.coyote = 0.15;
    else this.coyote = Math.max(0, this.coyote - dt);
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.playerVel.y = this.template === 'sky' ? 9.6 : 8.4;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      if (window.AUSfx) window.AUSfx.play('jump');
      if (window.AUStore) window.AUStore.note('jumps');
      if (this.particles) this.particles.jumpPuff(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    }

    // Gravity
    this.playerVel.y -= 21.5 * dt;

    // Horizontal motion + collisions
    let nextX = this.playerPos.x + vx * dt;
    let nextZ = this.playerPos.z + vz * dt;

    if (this.template === 'maze') {
      // Slide cleanly against maze walls
      let hitX = false;
      let hitZ = false;
      for (const w of this.mazeWalls) {
        if (nextX > w.minX && nextX < w.maxX && this.playerPos.z > w.minZ && this.playerPos.z < w.maxZ) hitX = true;
        if (this.playerPos.x > w.minX && this.playerPos.x < w.maxX && nextZ > w.minZ && nextZ < w.maxZ) hitZ = true;
      }
      if (!hitX) this.playerPos.x = nextX;
      if (!hitZ) this.playerPos.z = nextZ;
    } else if (this.template === 'star') {
      const d = Math.hypot(nextX, nextZ);
      if (d > this.arenaRadius) {
        nextX = (nextX / d) * this.arenaRadius;
        nextZ = (nextZ / d) * this.arenaRadius;
      }
      this.playerPos.x = nextX;
      this.playerPos.z = nextZ;
    } else {
      this.playerPos.x = nextX;
      this.playerPos.z = nextZ;
    }

    // Vertical resolution
    this.playerPos.y += this.playerVel.y * dt;
    this.grounded = false;

    if (this.template === 'sky') {
      for (const p of this.platforms) {
        const dx = (this.playerPos.x - p.x) / (p.rx + 0.35);
        const dz = (this.playerPos.z - p.z) / (p.rz + 0.35);
        if (dx * dx + dz * dz <= 1.0 && this.playerVel.y <= 0 && this.playerPos.y >= p.y - 0.55 && this.playerPos.y <= p.y + 0.38) {
          this.playerPos.y = p.y;
          this.playerVel.y = 0;
          this.grounded = true;
          this.playerPos.x += p.dx || 0;
          if (p.isCheckpoint) {
            this.checkpoint.set(p.x, p.y + 0.25, p.z);
          }
          break;
        }
      }
      // Gentle respawn at last checkpoint cloud if she falls
      if (this.playerPos.y < this.checkpoint.y - 7.5) {
        this.playerPos.copy(this.checkpoint);
        this.playerVel.set(0, 0, 0);
        if (window.AUSfx) window.AUSfx.play('bump');
        if (this.particles) this.particles.jumpPuff(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      }
    } else {
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVel.y = 0;
        this.grounded = true;
      }
    }

    this.player.position.copy(this.playerPos);
    this.player.rotation.y = this.playerYaw;
    animateAvatar3D(this.player, dt, time, { speed: Math.hypot(vx, vz), airborne: !this.grounded });

    // Animate & collect treats
    for (const t of this.treats) {
      if (t.taken) continue;
      if (t.plat) {
        t.x = t.plat.x;
        t.y = t.plat.y + 0.88;
      }
      t.mesh.position.set(t.x, t.y + Math.sin(time * 3.4 + t.phase) * 0.16, t.z);
      t.mesh.rotation.y += dt * 2.2;
      const dist = Math.hypot(this.playerPos.x - t.x, (this.playerPos.y + 0.7) - t.y, this.playerPos.z - t.z);
      if (dist < 1.15) {
        t.taken = true;
        t.mesh.visible = false;
        this.score += 1;
        if (window.AUSfx) window.AUSfx.play('collect');
        if (window.AUStore) window.AUStore.note('visits');
        if (this.particles) this.particles.sparkle(t.x, t.y, t.z, 16);
        if (this.template === 'star' && this.score >= this.target) {
          this._finish(true);
          return;
        }
      }
    }

    // Check Goal Flag (Cloud Hopper & Maze Run)
    if (this.goal) {
      const gx = this.goal.position.x;
      const gy = this.goal.position.y;
      const gz = this.goal.position.z;
      const gdist = Math.hypot(this.playerPos.x - gx, this.playerPos.y - gy, this.playerPos.z - gz);
      if (gdist < 1.35) {
        if (this.template === 'sky' || this.score >= this.target) {
          this._finish(true);
          return;
        }
      }
    }

    // Animate & collide hazards
    for (const h of this.hazards) {
      if (h.mode === 'orbit') {
        h.angle += dt * h.speed * h.dir;
        h.mesh.position.set(Math.cos(h.angle) * h.orbitR, 0.55 + Math.abs(Math.sin(time * 4 + h.angle)) * 0.25, Math.sin(h.angle) * h.orbitR);
        h.mesh.rotation.y = -h.angle;
      } else if (h.mode === 'sway') {
        h.mesh.position.x = h.baseX + Math.sin(time * h.speed + h.phase) * h.amp;
        h.mesh.rotation.y += dt * 2.4;
      }
      if (this.invuln <= 0) {
        const hd = Math.hypot(this.playerPos.x - h.mesh.position.x, (this.playerPos.y + 0.55) - h.mesh.position.y, this.playerPos.z - h.mesh.position.z);
        if (hd < 0.88) {
          this.hearts -= 1;
          this.invuln = 1.6;
          this.playerVel.y = 5.2;
          if (window.AUSfx) window.AUSfx.play('bump');
          if (this.hearts <= 0) {
            this._finish(false);
            return;
          }
        }
      }
    }

    this._emitHud();
  }
}
