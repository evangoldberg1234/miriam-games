/* Full-screen Three.js 3D Toybox Engine for Mirlil's World with Realistic PBR & Classic modes. */
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import {
  buildSkyDome,
  buildClouds,
  buildStarfield,
  stdMat,
  getRenderStyle,
  isRealistic,
  setRenderStyle,
  getSkyPalette
} from './materials.js';
import { buildPMREMEnv, FilmicComposer } from './pbr.js';
import { ParticleSystem } from './particles3d.js';
import { createAvatar3D, animateAvatar3D, triggerAvatarEmote } from './avatar3d.js';
import { buildHouseDiorama, cellOf, cellCenter, ROOM_W, ROOM_D } from './furniture3d.js';
import { buildPlanetDiorama, PLANET_RADIUS } from './planet3d.js';
import { MiniGame3D } from './minigames3d.js';

class MirlilWorldEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.renderStyle = getRenderStyle();

    // Renderer tuned for iPad Safari WebGL2/WebGL1 + smooth 60fps
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.renderStyle === 'realistic' ? 1.04 : 1.08;

    // Lightweight filmic post-processing (safe automatic fallback if WebGL RT fails)
    this.composer = new FilmicComposer(this.renderer);
    this.composer.enabled = this.renderStyle === 'realistic';
    this.composer.resize(window.innerWidth, window.innerHeight);

    // Camera
    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 200);
    this.camera.position.set(0, 3.2, 6.2);

    // Smooth damped OrbitControls
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 0.85;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 30;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.16;

    // Lighting rig: warm golden-daylight sun + sky/ground bounce + subtle rim
    this.hemiLight = new THREE.HemisphereLight('#e6f4ff', '#89c48d', 0.92);
    this.scene.add(this.hemiLight);

    const maxTex = (this.renderer.capabilities && this.renderer.capabilities.maxTextureSize) || 2048;
    const shadowRes = maxTex >= 4096 ? 2048 : 1024;
    this.sunLight = new THREE.DirectionalLight('#fff5da', 1.48);
    this.sunLight.position.set(11, 16, 13);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 52;
    const sc = 13.5;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.028;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#ffd4f6', 0.48);
    this.rimLight.position.set(-10, 7, -12);
    this.scene.add(this.rimLight);

    this.envGroup = new THREE.Group();
    this.worldGroup = new THREE.Group();
    this.scene.add(this.envGroup, this.worldGroup);
    this.particles = new ParticleSystem(this.scene);

    // State
    this.mode = 'people'; // people | houses | planets | games
    this.subMode = 'look'; // look | place | walk | play
    this.drawerOpen = true;
    this.envKey = '';
    this.clouds = null;
    this.starfield = null;
    this.skyDome = null;
    this.currentSunDir = new THREE.Vector3(0.5, 0.52, 0.68).normalize();
    this._lastView = null;

    // Active mode entities
    this.avatarEntity = null;
    this.studioStage = null;
    this.houseData = null;
    this.planetData = null;
    this.miniGame = null;
    this.previewHero = null;

    // Walker state (shared by Houses walk & Planets walk)
    this.walker = null;
    this.walkerPos = new THREE.Vector3(0, 0, 2.2);
    this.walkerVel = new THREE.Vector3(0, 0, 0);
    this.walkerYaw = Math.PI;
    this.walkerGrounded = true;
    this.walkerCoyote = 0;
    this.walkerJumpBuf = 0;

    // Input (keyboard + virtual thumbstick)
    this.keys = { w: false, a: false, s: false, d: false, up: false, down: false, left: false, right: false };
    this.stick = { x: 0, z: 0 };
    this.cameraGoalPos = null;
    this.cameraGoalTarget = null;
    this.userDraggingOrbit = false;
    this.onFloorAction = null;

    // Raycaster for floor tap/drag in place mode
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.activeFloorDrag = null;

    this._bindEvents();
    this._setEnvironment('studio', true);
    this._raf = requestAnimationFrame(() => this._loop());
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this.resize());
    }

    this.controls.addEventListener('start', () => {
      this.userDraggingOrbit = true;
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
    });
    this.controls.addEventListener('end', () => {
      this.userDraggingOrbit = false;
    });

    // Keyboard movement (WASD + Arrows + Spacebar to jump)
    window.addEventListener('keydown', (event) => {
      const tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = event.key;
      if (k === ' ' || event.code === 'Space') {
        event.preventDefault();
        this.jump();
        return;
      }
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { event.preventDefault(); this.keys.up = true; }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { event.preventDefault(); this.keys.down = true; }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { event.preventDefault(); this.keys.left = true; }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { event.preventDefault(); this.keys.right = true; }
    });

    window.addEventListener('keyup', (event) => {
      const k = event.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') this.keys.up = false;
      else if (k === 'ArrowDown' || k === 's' || k === 'S') this.keys.down = false;
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.keys.left = false;
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.keys.right = false;
    });

    // Pointer raycasting for Place mode (Houses & Planets)
    this.canvas.addEventListener('pointerdown', (e) => this._onPointer(e, 'down'));
    this.canvas.addEventListener('pointermove', (e) => this._onPointer(e, 'move'));
    this.canvas.addEventListener('pointerup', (e) => this._onPointer(e, 'up'));
    this.canvas.addEventListener('pointercancel', (e) => this._onPointer(e, 'cancel'));

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  resize() {
    const vv = window.visualViewport;
    const w = Math.max(1, Math.round((vv && vv.width) || window.innerWidth));
    const h = Math.max(1, Math.round((vv && vv.height) || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) this.composer.resize(w, h);
  }

  getRenderStyle() {
    return this.renderStyle;
  }

  toggleRenderStyle() {
    return this.setRenderStyle(this.renderStyle === 'realistic' ? 'classic' : 'realistic');
  }

  setRenderStyle(nextStyle) {
    const mode = setRenderStyle(nextStyle);
    this.renderStyle = mode;
    const real = mode === 'realistic';
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = real ? 1.04 : 1.08;
    if (this.composer) {
      this.composer.enabled = real;
      if (real) {
        const sz = new THREE.Vector2();
        this.renderer.getSize(sz);
        this.composer.resize(Math.max(1, sz.x), Math.max(1, sz.y));
      }
    }
    this.envKey = '';
    // Rebuild active view preserving camera pose & walker position
    const savedPos = this.camera.position.clone();
    const savedTgt = this.controls.target.clone();
    const v = this._lastView;
    if (v && this.subMode !== 'play') {
      if (v.kind === 'people') {
        this.showAvatarStudio(v.avatarSpec, { resetCam: false });
      } else if (v.kind === 'houses') {
        this.showHouse(v.house, v.allAvatars, Object.assign({}, v.opts, { keepMode: true, resetCam: false }));
      } else if (v.kind === 'planets') {
        this.showPlanet(v.planet, v.allHouses, v.allAvatars, Object.assign({}, v.opts, { keepMode: true, resetCam: false }));
      } else if (v.kind === 'skits') {
        this.showSkitStage(v.backdrop, v.castSpecs, { resetCam: false });
      } else if (v.kind === 'gamePreview') {
        this.showGamePreview(v.gameSpec, v.avatarData, v.planetData, v.allHouses, v.allAvatars);
      }
      this.camera.position.copy(savedPos);
      this.controls.target.copy(savedTgt);
      this.controls.update();
    } else if (this.envBiomeLast) {
      this._setEnvironment(this.envBiomeLast, this.envStarsLast);
    }
    window.dispatchEvent(new CustomEvent('au-render-style-change', { detail: { style: mode } }));
    return mode;
  }

  setDrawerOpen(open) {
    this.drawerOpen = !!open;
    if (this.subMode !== 'walk' && this.subMode !== 'play') {
      this._nudgeCameraForDrawer();
    }
  }

  _drawerYOffset() {
    if (!this.drawerOpen) return 0;
    const narrow = window.innerWidth <= 520;
    if (this.mode === 'people') return narrow ? -0.35 : -0.25;
    if (this.mode === 'houses') return narrow ? -0.9 : -0.65;
    if (this.mode === 'planets') return narrow ? -1.4 : -0.95;
    if (this.mode === 'skits') return narrow ? -0.55 : -0.45;
    return -0.8;
  }

  _nudgeCameraForDrawer() {
    const off = this._drawerYOffset();
    if (this.mode === 'people') {
      this.cameraGoalTarget = new THREE.Vector3(0, 0.92 + off, 0);
    } else if (this.mode === 'houses') {
      this.cameraGoalTarget = new THREE.Vector3(0, 0.75 + off, 0);
    } else if (this.mode === 'planets') {
      this.cameraGoalTarget = new THREE.Vector3(0, 0.5 + off, 0);
    } else if (this.mode === 'skits') {
      this.cameraGoalTarget = new THREE.Vector3(0, 0.95 + off, 0);
    }
  }

  _clearGroup(grp) {
    while (grp.children.length) {
      grp.remove(grp.children[0]);
    }
  }

  _setEnvironment(biomeKey, withStars = true) {
    const real = isRealistic();
    const key = `${biomeKey}:${withStars ? 1 : 0}:${real ? 'R' : 'C'}`;
    if (this.envKey === key) return;
    this.envKey = key;
    this.envBiomeLast = biomeKey;
    this.envStarsLast = withStars;
    this._clearGroup(this.envGroup);

    const pal = getSkyPalette(biomeKey);
    const isNight = !!pal.isNight || biomeKey === 'galaxy';
    const sunDirArr = pal.sunDir || [0.5, 0.52, 0.68];
    this.currentSunDir.set(sunDirArr[0], sunDirArr[1], sunDirArr[2]).normalize();

    this.scene.background = new THREE.Color(pal.mid);
    this.scene.fog = new THREE.FogExp2(pal.fog, real ? (pal.fogDensity || 0.0085) : (biomeKey === 'galaxy' ? 0.008 : 0.011));

    this.sunLight.color.set(pal.sun);
    this.sunLight.position.copy(this.currentSunDir).multiplyScalar(22);
    this.sunLight.intensity = real ? (isNight ? 1.45 : 2.95) : 1.48;
    this.hemiLight.color.set(pal.hemiSky);
    this.hemiLight.groundColor.set(pal.hemiGround);
    this.hemiLight.intensity = real ? (isNight ? 0.36 : 0.42) : 0.92;
    this.rimLight.color.set(real ? (isNight ? '#8ba8ff' : '#a8c8f0') : '#ffd4f6');
    this.rimLight.intensity = real ? (isNight ? 0.32 : 0.18) : 0.48;

    // Procedural PMREM reflections in Realistic Mode
    if (real) {
      const envTex = buildPMREMEnv(this.renderer, biomeKey, pal);
      this.scene.environment = envTex || null;
      if (this.composer) {
        this.composer.setMood(isNight, isNight ? 1.08 : (biomeKey === 'cloud' ? 0.82 : 0.88));
      }
    } else {
      this.scene.environment = null;
    }

    this.skyDome = buildSkyDome(pal, biomeKey === 'galaxy' || withStars, {
      sunDir: this.currentSunDir,
      isNight,
      cloudAmount: pal.cloudAmount
    });
    this.envGroup.add(this.skyDome);

    if (biomeKey !== 'galaxy') {
      const cloudCol = biomeKey === 'candy' ? (real ? '#fff0f2' : '#fff0f8') : biomeKey === 'desert' ? '#fff4dd' : '#ffffff';
      this.clouds = buildClouds(real ? 6 : 7, cloudCol, real ? 32 : 28, real ? 11.8 : 10.5);
      this.envGroup.add(this.clouds);
    } else {
      this.clouds = null;
    }

    if (withStars || biomeKey === 'galaxy' || biomeKey === 'crystal') {
      this.starfield = buildStarfield(biomeKey === 'galaxy' ? 320 : (real && !isNight ? 40 : 120), 54);
      this.envGroup.add(this.starfield);
    } else {
      this.starfield = null;
    }
  }

  _flyTo(pos, target) {
    this.cameraGoalPos = pos.clone();
    this.cameraGoalTarget = target.clone();
  }

  resetCamera() {
    const off = this._drawerYOffset();
    const narrow = window.innerWidth <= 520;
    if (this.mode === 'people') {
      this._flyTo(new THREE.Vector3(0.4, 2.05, narrow ? 5.2 : 4.4), new THREE.Vector3(0, 0.92 + off, 0));
    } else if (this.mode === 'houses') {
      this._flyTo(new THREE.Vector3(6.8, 7.2, narrow ? 11.4 : 8.6), new THREE.Vector3(0, 0.75 + off, 0));
    } else if (this.mode === 'planets') {
      this._flyTo(new THREE.Vector3(0, narrow ? 12.2 : 10.5, narrow ? 25.5 : 19.5), new THREE.Vector3(0, 0.5 + off, 0));
    } else if (this.mode === 'skits') {
      this._flyTo(new THREE.Vector3(0, 2.35, narrow ? 10.6 : 7.0), new THREE.Vector3(0, 0.9 + off, 0));
    } else if (this.mode === 'games') {
      this._flyTo(new THREE.Vector3(0, 8.2, 16.2), new THREE.Vector3(0, 0.6 + off, 0));
    }
  }

  /* ---- FAST LIVE AVATAR UPDATE (for sliding color palette & haircut sliders) ---- */
  updateAvatarStudio(avatarSpec, opts = {}) {
    if (this.mode !== 'people' || !this.studioStage) {
      this.showAvatarStudio(avatarSpec, opts);
      return;
    }
    this._lastView = { kind: 'people', avatarSpec };
    const prevRotY = this.avatarEntity ? this.avatarEntity.rotation.y : 0;
    if (this.avatarEntity) this.worldGroup.remove(this.avatarEntity);
    this.avatarEntity = createAvatar3D(avatarSpec || {});
    this.avatarEntity.rotation.y = prevRotY;
    this.worldGroup.add(this.avatarEntity);
    if (opts.sparkle) {
      this.particles.sparkle(0, 1.15, 0, 10);
    }
  }

  /* ---- MODE 1: AVATAR STUDIO (PEOPLE) ---- */
  showAvatarStudio(avatarSpec, opts = {}) {
    this._lastView = { kind: 'people', avatarSpec };
    const wasPeople = this.mode === 'people';
    this.mode = 'people';
    this.subMode = 'look';
    this.miniGame = null;
    this.houseData = null;
    this.planetData = null;
    this.walker = null;
    this.onFloorAction = null;
    this.controls.enabled = true;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 8.5;

    this._setEnvironment('studio', true);
    this._clearGroup(this.worldGroup);

    // Polished marble/stone turntable pedestal in Realistic Mode, pastel toybox in Classic
    const real = isRealistic();
    const stage = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.75, 0.34, 40),
      stdMat(real ? '#e8e4dc' : '#fffdf8', { kind: real ? 'stone' : '', repeat: [2, 1], roughness: real ? 0.32 : 0.35 })
    );
    disc.position.y = -0.17;
    disc.receiveShadow = true;
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.075, 14, 48),
      stdMat(real ? '#d8b664' : '#a97bff', { kind: real ? 'gold' : '', roughness: 0.25, emissive: real ? '#d8a644' : '#7b4bff', emissiveIntensity: real ? 0.14 : 0.25 })
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = -0.02;
    const rugPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 0.03, 36),
      stdMat(real ? '#c9b4c4' : '#ffe0f2', { kind: real ? 'rug' : '', accent: '#e8d090', roughness: 0.85 })
    );
    rugPad.position.y = 0.015;
    rugPad.receiveShadow = true;
    stage.add(disc, trimRing, rugPad);

    // Cute floating studio decor stars around pedestal
    const starCols = ['#ffe14a', '#ff7ab8', '#49d6ff', '#a97bff'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        stdMat(starCols[i % starCols.length], { roughness: 0.2, emissive: starCols[i % starCols.length], emissiveIntensity: 0.4 })
      );
      orb.position.set(Math.cos(a) * 2.35, 0.55 + (i % 3) * 0.45, Math.sin(a) * 2.35);
      orb.userData.floatBase = orb.position.y;
      orb.userData.phase = i * 1.1;
      stage.add(orb);
    }

    this.studioStage = stage;
    this.worldGroup.add(stage);

    this.avatarEntity = createAvatar3D(avatarSpec || {});
    this.worldGroup.add(this.avatarEntity);

    if (!wasPeople || opts.resetCam) {
      this.resetCamera();
    }
    if (opts.sparkle) {
      this.particles.sparkle(0, 1.1, 0, 14);
    }
  }

  playEmote(kind) {
    if (this.avatarEntity) {
      triggerAvatarEmote(this.avatarEntity, kind);
      if (window.AUSfx) window.AUSfx.play(kind === 'jump' ? 'jump' : 'emote');
      this.particles.sparkle(0, 1.25, 0, 12);
    }
  }

  /* ---- MODE 2: 3D HOUSE BUILDER & WALK-IN INTERIOR ---- */
  showHouse(house, allAvatars, opts = {}) {
    this._lastView = { kind: 'houses', house, allAvatars, opts };
    const wasHouses = this.mode === 'houses';
    const keepWalk = wasHouses && this.subMode === 'walk' && opts.walk !== false;
    this.mode = 'houses';
    this.subMode = opts.walk ? 'walk' : (opts.place ? 'place' : (keepWalk ? 'walk' : (opts.keepMode ? this.subMode : 'look')));
    this.miniGame = null;
    this.planetData = null;
    this.avatarEntity = null;
    this.controls.enabled = this.subMode === 'look';
    this.controls.minDistance = 5.0;
    this.controls.maxDistance = 20.0;

    this._setEnvironment('house', false);
    this._clearGroup(this.worldGroup);

    this.houseData = buildHouseDiorama(house, allAvatars, opts.selectedItem || null, opts.popKey || null);
    this.worldGroup.add(this.houseData.group);
    this.onFloorAction = opts.onFloor || null;

    if (this.subMode === 'walk') {
      const heroSpec = (allAvatars && allAvatars[0]) || (window.AUCatalog && window.AUCatalog.blankAvatar()) || {};
      this.walker = createAvatar3D(heroSpec);
      if (!keepWalk) {
        this.walkerPos.set(0, 0.02, 2.0);
        this.walkerVel.set(0, 0, 0);
        this.walkerYaw = Math.PI;
      }
      this.walker.position.copy(this.walkerPos);
      this.walker.rotation.y = this.walkerYaw;
      this.worldGroup.add(this.walker);
    } else {
      this.walker = null;
    }

    if (!wasHouses || opts.resetCam) {
      this.resetCamera();
    }
  }

  setHouseMode(nextMode, allAvatars) {
    if (this.mode !== 'houses') return;
    this.subMode = nextMode; // look | place | walk
    this.controls.enabled = nextMode === 'look';
    if (this.houseData && this.houseData.hoverTile) {
      this.houseData.hoverTile.visible = false;
    }
    if (nextMode === 'walk') {
      if (!this.walker) {
        const heroSpec = (allAvatars && allAvatars[0]) || {};
        this.walker = createAvatar3D(heroSpec);
        this.walkerPos.set(0, 0.02, 2.0);
        this.walkerVel.set(0, 0, 0);
        this.walkerYaw = Math.PI;
        this.walker.position.copy(this.walkerPos);
        this.walker.rotation.y = this.walkerYaw;
        this.worldGroup.add(this.walker);
      }
      if (window.AUStore) window.AUStore.note('visits');
    } else if (this.walker) {
      this.worldGroup.remove(this.walker);
      this.walker = null;
      this.resetCamera();
    }
  }

  /* ---- MODE 3: 3D PLANET EXPLORER & POPULATOR ---- */
  showPlanet(planet, allHouses, allAvatars, opts = {}) {
    this._lastView = { kind: 'planets', planet, allHouses, allAvatars, opts };
    const wasPlanets = this.mode === 'planets';
    const keepWalk = wasPlanets && this.subMode === 'walk' && opts.walk !== false;
    this.mode = 'planets';
    this.subMode = opts.walk ? 'walk' : (opts.place ? 'place' : (keepWalk ? 'walk' : (opts.keepMode ? this.subMode : 'look')));
    this.miniGame = null;
    this.houseData = null;
    this.avatarEntity = null;
    this.controls.enabled = this.subMode === 'look';
    this.controls.minDistance = 8.0;
    this.controls.maxDistance = 32.0;

    this._setEnvironment(planet.biome || 'candy', planet.stars !== false);
    this._clearGroup(this.worldGroup);

    this.planetData = buildPlanetDiorama(planet, allHouses, allAvatars, opts.armed || null);
    this.worldGroup.add(this.planetData.group);
    this.onFloorAction = opts.onFloor || null;

    if (this.subMode === 'walk') {
      const heroSpec = (allAvatars && allAvatars[0]) || {};
      this.walker = createAvatar3D(heroSpec);
      if (!keepWalk) {
        this.walkerPos.set(0, 0, 4.8);
        this.walkerVel.set(0, 0, 0);
        this.walkerYaw = Math.PI;
      }
      this.walker.position.copy(this.walkerPos);
      this.walker.rotation.y = this.walkerYaw;
      this.worldGroup.add(this.walker);
    } else {
      this.walker = null;
    }

    if (!wasPlanets || opts.resetCam) {
      this.resetCamera();
    }
  }

  setPlanetMode(nextMode, allAvatars) {
    if (this.mode !== 'planets') return;
    this.subMode = nextMode;
    this.controls.enabled = nextMode === 'look';
    if (nextMode === 'walk') {
      if (!this.walker) {
        const heroSpec = (allAvatars && allAvatars[0]) || {};
        this.walker = createAvatar3D(heroSpec);
        this.walkerPos.set(0, 0, 4.8);
        this.walkerVel.set(0, 0, 0);
        this.walkerYaw = Math.PI;
        this.walker.position.copy(this.walkerPos);
        this.walker.rotation.y = this.walkerYaw;
        this.worldGroup.add(this.walker);
      }
      if (window.AUStore) window.AUStore.note('visits');
    } else if (this.walker) {
      this.worldGroup.remove(this.walker);
      this.walker = null;
      this.resetCamera();
    }
  }

  /* ---- MODE 5: 3D SKIT STUDIO STAGE ---- */
  showSkitStage(backdrop, castSpecs, opts = {}) {
    this._lastView = { kind: 'skits', backdrop, castSpecs };
    const wasSkits = this.mode === 'skits';
    this.mode = 'skits';
    this.subMode = 'look';
    this.miniGame = null;
    this.houseData = null;
    this.planetData = null;
    this.walker = null;
    this.avatarEntity = null;
    this.previewHero = null;
    this.onFloorAction = null;
    this.controls.enabled = true;
    this.controls.minDistance = 3.6;
    this.controls.maxDistance = 14.0;

    const biomeMap = {
      candy: 'candy',
      crystal: 'crystal',
      ocean: 'ocean',
      forest: 'forest',
      desert: 'desert',
      cloud: 'cloud',
      galaxy: 'galaxy',
      cottage: 'house',
      studio: 'studio'
    };
    const envKey = biomeMap[backdrop] || 'candy';
    this._setEnvironment(envKey, envKey === 'galaxy' || envKey === 'crystal' || envKey === 'studio');
    this._clearGroup(this.worldGroup);

    const real = isRealistic();
    const stageColors = {
      candy: ['#ffd8f0', '#ff5d8f'],
      crystal: ['#d9c8ff', '#49d6ff'],
      ocean: ['#b8f0ff', '#1e88e5'],
      forest: ['#c8f0c8', '#2f9e57'],
      desert: ['#ffe6b8', '#f08a24'],
      cloud: ['#ffffff', '#94c5ff'],
      galaxy: ['#2d1d66', '#ff8ad4'],
      cottage: ['#ffe7cf', '#7b4bff'],
      studio: ['#f2eee6', '#d8b664']
    };
    const cols = stageColors[backdrop] || stageColors.candy;

    const stage = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.15, 0.36, 48),
      stdMat(cols[0], { kind: real ? 'stone' : '', roughness: 0.42 })
    );
    base.position.y = -0.18;
    base.receiveShadow = true;
    stage.add(base);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(3.86, 0.085, 14, 56),
      stdMat(cols[1], { roughness: 0.25, emissive: cols[1], emissiveIntensity: 0.35 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.02;
    stage.add(rim);

    // Stage arch backdrop props
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.18 + (i / 4) * Math.PI * 0.64;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        stdMat(i % 2 === 0 ? '#ffe14a' : cols[1], { roughness: 0.2, emissive: i % 2 === 0 ? '#ffb703' : cols[1], emissiveIntensity: 0.5 })
      );
      orb.position.set(Math.cos(a) * -3.45, 2.25 + Math.sin(a * 2) * 0.35, -1.6 - Math.sin(a) * 0.8);
      orb.userData.floatBase = orb.position.y;
      orb.userData.phase = i * 0.9;
      stage.add(orb);
    }

    this.skitStage = stage;
    this.worldGroup.add(stage);

    const list = Array.isArray(castSpecs) ? castSpecs.slice(0, 3) : [];
    const xs = list.length <= 1 ? [0] : (list.length === 2 ? [-1.18, 1.18] : [-1.68, 0, 1.68]);
    const yaws = list.length <= 1 ? [0] : (list.length === 2 ? [0.28, -0.28] : [0.32, 0, -0.32]);
    this.skitActors = [];
    this.skitRings = [];

    for (let i = 0; i < list.length; i++) {
      const actor = createAvatar3D(list[i] || {}, { noPet: i > 0 });
      actor.position.set(xs[i], 0, list.length === 3 && i === 1 ? -0.35 : 0.12);
      actor.rotation.y = yaws[i];
      this.worldGroup.add(actor);
      this.skitActors.push(actor);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.05, 10, 32),
        stdMat('#ffe14a', { roughness: 0.2, emissive: '#ffb703', emissiveIntensity: 0.65, transparent: true, opacity: 0.22 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(actor.position.x, 0.02, actor.position.z);
      this.worldGroup.add(ring);
      this.skitRings.push(ring);
    }

    if (typeof opts.activeIndex === 'number') {
      this.highlightSkitActor(opts.activeIndex);
    }

    if (!wasSkits || opts.resetCam) {
      this.resetCamera();
    }
  }

  highlightSkitActor(index) {
    if (!this.skitRings) return;
    for (let i = 0; i < this.skitRings.length; i++) {
      const on = i === index;
      const ring = this.skitRings[i];
      ring.material.opacity = on ? 0.95 : 0.2;
      ring.scale.setScalar(on ? 1.15 : 0.95);
    }
  }

  triggerSkitActor(index, pose) {
    if (!this.skitActors || !this.skitActors[index]) return;
    const actor = this.skitActors[index];
    this.highlightSkitActor(index);
    triggerAvatarEmote(actor, pose || 'wave');
    this.particles.sparkle(actor.position.x, 1.45, actor.position.z, 14);
  }

  /* ---- MODE 4: 3D MINI-GAMES ---- */
  showGamePreview(gameSpec, avatarData, planetData, allHouses, allAvatars) {
    this._lastView = { kind: 'gamePreview', gameSpec, avatarData, planetData, allHouses, allAvatars };
    const wasGames = this.mode === 'games' && this.subMode !== 'play';
    this.mode = 'games';
    this.subMode = 'look';
    this.miniGame = null;
    this.houseData = null;
    this.walker = null;
    this.avatarEntity = null;
    this.onFloorAction = null;
    this.controls.enabled = true;
    this.controls.minDistance = 7.5;
    this.controls.maxDistance = 28.0;

    const planet = planetData || { biome: 'candy', rings: true, moons: 1, glow: true, stars: true, houses: [], people: [] };
    this._setEnvironment(planet.biome || 'candy', planet.stars !== false);
    this._clearGroup(this.worldGroup);

    this.planetData = buildPlanetDiorama(planet, allHouses, allAvatars, null);
    this.worldGroup.add(this.planetData.group);

    this.previewHero = createAvatar3D(avatarData || {});
    this.previewHero.position.set(0, 0, 3.2);
    this.previewHero.scale.setScalar(1.18);
    this.worldGroup.add(this.previewHero);

    if (!wasGames) {
      this.resetCamera();
    }
  }

  startMiniGame(gameSpec, avatarData, planetData, allHouses, allAvatars, callbacks) {
    this.mode = 'games';
    this.subMode = 'play';
    this.controls.enabled = false;
    this.houseData = null;
    this.planetData = null;
    this.walker = null;
    this.avatarEntity = null;
    this.previewHero = null;
    this.onFloorAction = null;

    const planet = planetData || { biome: 'candy', rings: true, moons: 1, glow: true, stars: true, houses: [], people: [] };
    const envBiome = gameSpec.template === 'sky' ? 'cloud' : (planet.biome || 'candy');
    this._setEnvironment(envBiome, planet.stars !== false);
    this._clearGroup(this.worldGroup);
    this.particles.clear();

    this.miniGame = new MiniGame3D(gameSpec, avatarData, planet, allHouses, allAvatars, this.particles, callbacks);
    this.worldGroup.add(this.miniGame.group);

    if (window.AUStore) window.AUStore.note('visits');
  }

  stopMiniGame() {
    this.miniGame = null;
    this.subMode = 'look';
    this.controls.enabled = true;
  }

  /* ---- INPUT & INTERACTIONS ---- */
  setStick(x, z) {
    this.stick.x = Math.max(-1, Math.min(1, Number(x) || 0));
    this.stick.z = Math.max(-1, Math.min(1, Number(z) || 0));
  }

  jump() {
    if (this.mode === 'people' && this.avatarEntity) {
      this.playEmote('jump');
      return;
    }
    if (this.subMode === 'play' && this.miniGame) {
      this.miniGame.queueJump();
      return;
    }
    if (this.subMode === 'walk' && this.walker) {
      this.walkerJumpBuf = 0.16;
    }
  }

  sparkleAt(x, y, z, count = 16) {
    this.particles.sparkle(x, y, z, count);
  }

  cellOf(x, z) {
    return cellOf(x, z);
  }

  cellCenter(c, r) {
    return cellCenter(c, r);
  }

  snapshotAvatar(avatarSpec, size = 256) {
    try {
      const tempScene = new THREE.Scene();
      tempScene.background = new THREE.Color('#dfe8ff');
      const h = new THREE.HemisphereLight('#ffffff', '#cfa8ff', 1.1);
      const d = new THREE.DirectionalLight('#fff6e4', 1.35);
      d.position.set(4, 6, 6);
      tempScene.add(h, d);
      const ava = createAvatar3D(avatarSpec || {}, { noPet: true });
      ava.rotation.y = 0.25;
      tempScene.add(ava);

      const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
      cam.position.set(0, 1.28, 2.55);
      cam.lookAt(0, 1.12, 0);

      const prevSize = new THREE.Vector2();
      this.renderer.getSize(prevSize);
      const prevRatio = this.renderer.getPixelRatio();
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(size, size, false);
      this.renderer.render(tempScene, cam);
      const url = this.canvas.toDataURL('image/jpeg', 0.82);
      this.renderer.setPixelRatio(prevRatio);
      this.renderer.setSize(prevSize.x, prevSize.y, false);
      if (this.composer && this.composer.enabled) {
        this.composer.render(this.scene, this.camera);
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      return url;
    } catch (err) {
      return this.captureSnapshot(size);
    }
  }

  captureSnapshot(size = 256) {
    try {
      if (this.composer && this.composer.enabled) {
        this.composer.render(this.scene, this.camera);
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      const src = this.canvas;
      const side = Math.min(src.width, src.height);
      const sx = (src.width - side) / 2;
      const sy = (src.height - side) / 2;
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const g = out.getContext('2d');
      g.drawImage(src, sx, sy, side, side, 0, 0, size, size);
      return out.toDataURL('image/jpeg', 0.82);
    } catch (err) {
      return '';
    }
  }

  _floorHit(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerNdc.y = -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const target = this.mode === 'houses' && this.houseData ? this.houseData.floor :
                   this.mode === 'planets' && this.planetData ? this.planetData.surface : null;
    if (!target) return null;
    const hits = this.raycaster.intersectObject(target, false);
    return hits.length ? hits[0].point : null;
  }

  _onPointer(event, phase) {
    if (this.subMode !== 'place' || !this.onFloorAction) return;
    if (phase === 'down') {
      if (event.button && event.button !== 0) return;
      const pt = this._floorHit(event);
      if (!pt) return;
      this.activeFloorDrag = { id: event.pointerId };
      this.onFloorAction(pt, 'down');
    } else if (phase === 'move') {
      const pt = this._floorHit(event);
      if (this.mode === 'houses' && this.houseData && this.houseData.hoverTile) {
        const cell = pt ? cellOf(pt.x, pt.z) : null;
        if (cell) {
          const c = cellCenter(cell.c, cell.r);
          this.houseData.hoverTile.position.set(c.x, 0.032, c.z);
          this.houseData.hoverTile.visible = true;
        } else {
          this.houseData.hoverTile.visible = false;
        }
      }
      if (this.activeFloorDrag && event.pointerId === this.activeFloorDrag.id && pt) {
        this.onFloorAction(pt, 'move');
      }
    } else if (phase === 'up' || phase === 'cancel') {
      if (!this.activeFloorDrag || event.pointerId !== this.activeFloorDrag.id) return;
      const pt = this._floorHit(event);
      this.activeFloorDrag = null;
      this.onFloorAction(pt, 'up');
    }
  }

  _combinedInput() {
    let x = this.stick.x;
    let z = this.stick.z;
    if (this.keys.left) x -= 1;
    if (this.keys.right) x += 1;
    if (this.keys.up) z -= 1;
    if (this.keys.down) z += 1;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }

  _updateWalker(dt, time) {
    const input = this._combinedInput();
    const mag = Math.min(1, Math.hypot(input.x, input.z));
    const speed = this.mode === 'houses' ? 4.4 : 6.0;
    const camYaw = 0; // Follow camera looks along -Z toward character

    let vx = 0;
    let vz = 0;
    if (mag > 0.05) {
      vx = input.x * speed;
      vz = input.z * speed;
      const targetYaw = Math.atan2(vx, vz);
      let diff = targetYaw - this.walkerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.walkerYaw += diff * Math.min(1, dt * 12);
    }

    if (this.walkerGrounded) this.walkerCoyote = 0.14;
    else this.walkerCoyote = Math.max(0, this.walkerCoyote - dt);
    if (this.walkerJumpBuf > 0) this.walkerJumpBuf = Math.max(0, this.walkerJumpBuf - dt);

    if (this.walkerJumpBuf > 0 && this.walkerCoyote > 0) {
      this.walkerVel.y = 7.8;
      this.walkerGrounded = false;
      this.walkerCoyote = 0;
      this.walkerJumpBuf = 0;
      if (window.AUSfx) window.AUSfx.play('jump');
      if (window.AUStore) window.AUStore.note('jumps');
      this.particles.jumpPuff(this.walkerPos.x, this.walkerPos.y, this.walkerPos.z);
    }

    this.walkerVel.y -= 20 * dt;
    this.walkerPos.x += vx * dt;
    this.walkerPos.z += vz * dt;
    this.walkerPos.y += this.walkerVel.y * dt;

    // Bounds clamping
    if (this.mode === 'houses') {
      const limX = ROOM_W / 2 - 0.55;
      const limZ = ROOM_D / 2 - 0.55;
      this.walkerPos.x = Math.max(-limX, Math.min(limX, this.walkerPos.x));
      this.walkerPos.z = Math.max(-limZ, Math.min(limZ, this.walkerPos.z));
    } else if (this.mode === 'planets') {
      const d = Math.hypot(this.walkerPos.x, this.walkerPos.z);
      const maxR = PLANET_RADIUS - 0.7;
      if (d > maxR) {
        this.walkerPos.x = (this.walkerPos.x / d) * maxR;
        this.walkerPos.z = (this.walkerPos.z / d) * maxR;
      }
    }

    if (this.walkerPos.y <= 0.02) {
      this.walkerPos.y = 0.02;
      this.walkerVel.y = 0;
      this.walkerGrounded = true;
    }

    this.walker.position.copy(this.walkerPos);
    this.walker.rotation.y = this.walkerYaw;
    animateAvatar3D(this.walker, dt, time, { speed: Math.hypot(vx, vz), airborne: !this.walkerGrounded });

    // Silky 3rd-person follow camera
    const desiredPos = new THREE.Vector3(
      this.walkerPos.x * 0.75,
      this.walkerPos.y + (this.mode === 'houses' ? 4.4 : 5.4),
      this.walkerPos.z + (this.mode === 'houses' ? 5.6 : 7.8)
    );
    const desiredTarget = new THREE.Vector3(this.walkerPos.x, this.walkerPos.y + 1.0, this.walkerPos.z);
    this.camera.position.lerp(desiredPos, Math.min(1, dt * 6));
    this.controls.target.lerp(desiredTarget, Math.min(1, dt * 8));
    this.camera.lookAt(this.controls.target);
  }

  _loop() {
    this._raf = requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    const t = this.elapsed;

    // Animate realistic atmospheric sky dome clouds & sun glow
    if (this.skyDome && this.skyDome.userData && this.skyDome.userData.isRealisticSky) {
      const u = this.skyDome.material.uniforms;
      u.uTime.value = t;
      u.uSunDir.value.copy(this.currentSunDir);
    }

    // Drift clouds gently
    if (this.clouds) {
      for (const c of this.clouds.children) {
        c.userData.orbitAngle += dt * c.userData.orbitSpeed;
        c.position.x = Math.cos(c.userData.orbitAngle) * c.userData.orbitDist;
        c.position.z = Math.sin(c.userData.orbitAngle) * c.userData.orbitDist;
        c.position.y = c.userData.baseY + Math.sin(t * 0.7 + c.userData.orbitAngle) * 0.35;
      }
    }
    if (this.starfield) {
      this.starfield.rotation.y += dt * 0.014;
    }

    // Subtle wind sway on trees/bushes & animated water shader uniforms
    this.worldGroup.traverse((obj) => {
      if (obj.userData.sway) {
        const ph = obj.userData.swayPhase || 0;
        obj.rotation.z = Math.sin(t * 1.15 + ph) * 0.032;
        obj.rotation.x = Math.cos(t * 0.85 + ph * 1.3) * 0.022;
      }
      if (obj.userData.isShaderWater && obj.material && obj.material.uniforms) {
        obj.material.uniforms.uTime.value = t;
        obj.material.uniforms.uSunDir.value.copy(this.currentSunDir);
      }
    });

    // Mode animations
    if (this.mode === 'people' && this.avatarEntity) {
      animateAvatar3D(this.avatarEntity, dt, t);
      if (!this.userDraggingOrbit && !this.avatarEntity.userData.emote) {
        this.avatarEntity.rotation.y = Math.sin(t * 0.45) * 0.35;
      }
      if (this.studioStage) {
        for (const ch of this.studioStage.children) {
          if (ch.userData.floatBase !== undefined) {
            ch.position.y = ch.userData.floatBase + Math.sin(t * 2.2 + ch.userData.phase) * 0.14;
            ch.rotation.y += dt * 1.4;
          }
        }
      }
    }

    if (this.mode === 'houses' && this.houseData) {
      for (const g of this.houseData.guestAvatars) {
        animateAvatar3D(g, dt, t);
      }
      for (const piece of this.houseData.furnitureMeshes) {
        if (piece.userData.isPopping) {
          piece.userData.popAge += dt;
          const p = Math.min(1, piece.userData.popAge / 0.32);
          // Bouncy spring overshoot curve
          const s = p < 0.7 ? (p / 0.7) * 1.14 : 1.14 - ((p - 0.7) / 0.3) * 0.14;
          piece.scale.setScalar(Math.max(0.05, s));
          if (p >= 1) {
            piece.scale.setScalar(1);
            piece.userData.isPopping = false;
          }
        }
      }
    }

    if ((this.mode === 'planets' || (this.mode === 'games' && this.subMode !== 'play')) && this.planetData) {
      if (this.planetData.ringGroup) {
        this.planetData.ringGroup.rotation.y += dt * 0.18;
      }
      for (const m of this.planetData.moons) {
        const a = t * m.userData.orbitSpeed + m.userData.orbitPhase;
        m.position.set(Math.cos(a) * m.userData.orbitR, m.userData.orbitY + Math.sin(a * 1.5) * 0.35, Math.sin(a) * m.userData.orbitR);
      }
      for (const p of this.planetData.placedPeople) {
        animateAvatar3D(p, dt, t);
      }
      // Subtle ocean water shimmer (classic mode fallback)
      this.planetData.group.traverse((obj) => {
        if (obj.userData.isWater && !obj.userData.isShaderWater) {
          obj.position.y = -0.35 + Math.sin(t * 2.1) * 0.045;
        } else if (obj.userData.isFoam) {
          const s = 1 + Math.sin(t * 2.1) * 0.012;
          obj.scale.set(s, s, 1);
        }
      });
    }

    if (this.previewHero) {
      animateAvatar3D(this.previewHero, dt, t);
    }

    if (this.mode === 'skits' && this.skitActors) {
      for (let i = 0; i < this.skitActors.length; i++) {
        animateAvatar3D(this.skitActors[i], dt, t + i * 0.5);
      }
      if (this.skitStage) {
        for (const ch of this.skitStage.children) {
          if (ch.userData.floatBase !== undefined) {
            ch.position.y = ch.userData.floatBase + Math.sin(t * 2.1 + ch.userData.phase) * 0.14;
            ch.rotation.y += dt * 1.1;
          }
        }
      }
    }

    // Active walk or mini-game camera & physics
    if (this.subMode === 'walk' && this.walker) {
      this._updateWalker(dt, t);
    } else if (this.subMode === 'play' && this.miniGame) {
      const input = this._combinedInput();
      this.miniGame.update(dt, t, input, 0);
      const pp = this.miniGame.playerPos;
      const isMaze = this.miniGame.template === 'maze';
      const isSky = this.miniGame.template === 'sky';
      const desiredPos = new THREE.Vector3(
        pp.x * (isMaze ? 0.92 : 0.8),
        pp.y + (isMaze ? 8.2 : isSky ? 5.6 : 6.4),
        pp.z + (isMaze ? 6.4 : isSky ? 8.6 : 9.4)
      );
      const desiredTarget = new THREE.Vector3(pp.x, pp.y + 0.9, pp.z - (isSky ? 1.5 : 0));
      this.camera.position.lerp(desiredPos, Math.min(1, dt * 6.5));
      this.controls.target.lerp(desiredTarget, Math.min(1, dt * 8));
      this.camera.lookAt(this.controls.target);
    } else {
      // Smooth camera preset transitions
      if (this.cameraGoalPos) {
        this.camera.position.lerp(this.cameraGoalPos, Math.min(1, dt * 6.5));
        if (this.camera.position.distanceTo(this.cameraGoalPos) < 0.06) this.cameraGoalPos = null;
      }
      if (this.cameraGoalTarget) {
        this.controls.target.lerp(this.cameraGoalTarget, Math.min(1, dt * 6.5));
        if (this.controls.target.distanceTo(this.cameraGoalTarget) < 0.04) this.cameraGoalTarget = null;
      }
      this.controls.update();
    }

    this.particles.update(dt);
    if (this.composer && this.composer.enabled) {
      this.composer.render(this.scene, this.camera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

function boot() {
  const canvas = document.getElementById('world-canvas');
  if (!canvas) return;
  try {
    const engine = new MirlilWorldEngine(canvas);
    window.AUWorld3D = engine;
    window.dispatchEvent(new CustomEvent('au-world3d-ready', { detail: engine }));
  } catch (err) {
    console.error('Three.js init error:', err);
    window.AUWorld3DError = String(err && err.message || err);
    window.dispatchEvent(new CustomEvent('au-world3d-error', { detail: err }));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
