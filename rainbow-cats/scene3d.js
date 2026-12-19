/* Three.js 3D world engine for Miriam's Rainbow Cats.
   Renders a sunlit floating 3D Rainbow Island with adorable sculpted 3D rainbow cats,
   interactive striped mystery gift boxes, a giant 7-band 3D sky rainbow, drifting clouds,
   fluttering butterflies, particle bursts, and touch-first camera & tap controls. */
(function (root) {
  "use strict";

  var RAINBOW_HEX = [
    "#ff4d4d",
    "#ff9a1f",
    "#ffd60a",
    "#2ec45a",
    "#2f8cff",
    "#5a4cff",
    "#b14cff"
  ];

  var THEMES = [
    {
      name: "Sunny Rainbow Meadow",
      emoji: "🌈",
      skyTop: "#57bdff",
      skyMid: "#b5ebff",
      skyLow: "#fff0f8",
      fog: "#d8f3ff",
      grassMain: "#53d66c",
      grassLight: "#79ea89",
      grassDot: "#ffe866",
      cliffTop: "#ebb075",
      cliffBot: "#c97d4c",
      treeColors: ["#3fd16a", "#6be67f", "#ff85b3"],
      mushroomCap: "#ff5470",
      hemiSky: 0xffffff,
      hemiGround: 0x76e08b,
      sunColor: 0xfff8e6,
      sunIntensity: 1.05,
      starBoost: 0.45
    },
    {
      name: "Cotton Candy Garden",
      emoji: "🍭",
      skyTop: "#9f82ff",
      skyMid: "#ffc2e8",
      skyLow: "#fff3d4",
      fog: "#f5dcff",
      grassMain: "#57ddb5",
      grassLight: "#82f0cf",
      grassDot: "#ff99cc",
      cliffTop: "#d9a4ff",
      cliffBot: "#9e6be0",
      treeColors: ["#ff89c9", "#b78cff", "#6de3c6"],
      mushroomCap: "#ff9a1f",
      hemiSky: 0xfff2ff,
      hemiGround: 0x8ef0d0,
      sunColor: 0xfff2e0,
      sunIntensity: 1.0,
      starBoost: 0.7
    },
    {
      name: "Starlight Fairy Island",
      emoji: "✨",
      skyTop: "#333f9e",
      skyMid: "#7d5bd6",
      skyLow: "#f7b5df",
      fog: "#7a63c9",
      grassMain: "#3cc9ab",
      grassLight: "#65e6c8",
      grassDot: "#fff078",
      cliffTop: "#8b66d4",
      cliffBot: "#553699",
      treeColors: ["#5be8d5", "#c18aff", "#ff82c4"],
      mushroomCap: "#ffd60a",
      hemiSky: 0xdcd6ff,
      hemiGround: 0x52c7b8,
      sunColor: 0xffeef8,
      sunIntensity: 0.96,
      starBoost: 1.0
    },
    {
      name: "Sunbeam Candy Isle",
      emoji: "☀️",
      skyTop: "#3db4ff",
      skyMid: "#99f0ff",
      skyLow: "#fff7cc",
      fog: "#d4f7ff",
      grassMain: "#67de57",
      grassLight: "#96f27e",
      grassDot: "#ff8866",
      cliffTop: "#f7bd79",
      cliffBot: "#de8252",
      treeColors: ["#52d964", "#ffad42", "#5cc8ff"],
      mushroomCap: "#b14cff",
      hemiSky: 0xffffff,
      hemiGround: 0xffe08a,
      sunColor: 0xfff6d9,
      sunIntensity: 1.08,
      starBoost: 0.5
    }
  ];

  function createRainbowCats3D(options) {
    var THREE = root.THREE;
    if (!THREE) {
      throw new Error("Three.js is not loaded.");
    }

    var container = options.container;
    var onTapTile = options.onTapTile || function () {};
    var onHoverChange = options.onHoverChange || function () {};
    var reducedMotion = false;
    try {
      reducedMotion = !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (err) {
      reducedMotion = false;
    }

    /* Renderer */
    var renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.id = "rc-canvas";
    renderer.domElement.className = "rc-canvas";
    renderer.domElement.setAttribute("aria-label", "3D Rainbow Cats Island");
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160);

    /* Lighting tuned for rich, saturated storybook 3D color & crisp soft shadows */
    var hemiLight = new THREE.HemisphereLight(0xffffff, 0x62c97a, 0.56);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    var sunLight = new THREE.DirectionalLight(0xfff6e0, 0.92);
    sunLight.position.set(9, 18, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 48;
    sunLight.shadow.camera.left = -12;
    sunLight.shadow.camera.right = 12;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    sunLight.shadow.bias = -0.0008;
    scene.add(sunLight);

    var rimLight = new THREE.DirectionalLight(0xffd6f6, 0.28);
    rimLight.position.set(-10, 8, -12);
    scene.add(rimLight);

    /* Scene groups */
    var skyDome = null;
    var worldGroup = new THREE.Group();
    scene.add(worldGroup);

    var islandGroup = new THREE.Group();
    worldGroup.add(islandGroup);

    var boardGroup = new THREE.Group();
    worldGroup.add(boardGroup);

    var particleGroup = new THREE.Group();
    worldGroup.add(particleGroup);

    var spriteGroup = new THREE.Group();
    worldGroup.add(spriteGroup);

    /* Shared procedural textures */
    var boxSideTex = makeBoxSideTexture();
    var boxTopTex = makeBoxTopTexture();
    var starTex = makeStarTexture();
    var heartTex = makeHeartTexture();

    /* Dynamic state */
    var currentTheme = THEMES[0];
    var currentLevel = 1;
    var tilesMeta = [];
    var spotEntries = [];
    var hitTargets = [];
    var clouds = [];
    var butterflies = [];
    var flowers = [];
    var skyStars = [];
    var giantRainbowGroup = null;
    var particles = [];
    var popSprites = [];
    var hoveredIndex = -1;
    var celebrateTimer = 0;
    var lockedInput = false;
    var paused = false;

    /* Layout & camera orbit */
    var SPACING = 2.3;
    var layoutCols = 3;
    var layoutRows = 3;
    var baseAzimuth = 0;
    var baseElevation = 0.78; /* ~44.7 deg */
    var orbitYaw = 0;
    var orbitPitch = 0;
    var targetYaw = 0;
    var targetPitch = 0;
    var cameraDist = 14;
    var targetCameraDist = 14;
    var lookTarget = new THREE.Vector3(0, 0.3, 0);
    var lastWidth = 0;
    var lastHeight = 0;

    /* Pointer tracking (touch-first tap vs smooth orbit) */
    var raycaster = new THREE.Raycaster();
    var pointerNdc = new THREE.Vector2();
    var pointerDown = false;
    var activePointerId = null;
    var downX = 0;
    var downY = 0;
    var lastX = 0;
    var lastY = 0;
    var dragged = false;
    var TAP_SLOP_PX = 16;

    /* ---------- Procedural Textures ---------- */
    function makeSkyTexture(theme) {
      var canvas = document.createElement("canvas");
      canvas.width = 16;
      canvas.height = 256;
      var ctx = canvas.getContext("2d");
      var grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, theme.skyTop);
      grad.addColorStop(0.45, theme.skyMid);
      grad.addColorStop(0.75, theme.skyLow);
      grad.addColorStop(1.0, theme.skyMid);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 256);
      var tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeGrassTexture(theme) {
      var canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = theme.grassMain;
      ctx.fillRect(0, 0, 256, 256);

      /* Soft sunny mottled patches */
      var i;
      for (i = 0; i < 65; i++) {
        var x = ((i * 73) % 256);
        var y = ((i * 137) % 256);
        var r = 14 + (i % 18);
        ctx.fillStyle = theme.grassLight;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      /* Tiny meadow flecks */
      for (i = 0; i < 42; i++) {
        var fx = ((i * 97 + 19) % 256);
        var fy = ((i * 53 + 31) % 256);
        ctx.fillStyle = i % 3 === 0 ? theme.grassDot : "#ffffff";
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      var tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeBoxSideTexture() {
      var canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 256, 256);

      /* Diagonal bright rainbow stripes */
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-Math.PI / 4);
      var stripeW = 30;
      var idx = 0;
      var x;
      for (x = -260; x < 260; x += stripeW) {
        ctx.fillStyle = RAINBOW_HEX[idx % RAINBOW_HEX.length];
        ctx.fillRect(x, -260, stripeW, 520);
        idx += 1;
      }
      ctx.restore();

      /* Soft pastel gloss overlay */
      var gloss = ctx.createLinearGradient(0, 0, 0, 256);
      gloss.addColorStop(0, "rgba(255,255,255,0.28)");
      gloss.addColorStop(0.5, "rgba(255,255,255,0.04)");
      gloss.addColorStop(1, "rgba(58,29,92,0.12)");
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, 256, 256);

      /* Crisp storybook frame */
      ctx.strokeStyle = "#3a1d5c";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 246, 246);

      var tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeBoxTopTexture() {
      var canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      var ctx = canvas.getContext("2d");

      /* Soft sunny pastel rainbow background */
      var grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#fff8fb");
      grad.addColorStop(0.5, "#fff4d9");
      grad.addColorStop(1, "#eaf6ff");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      /* Rainbow border bands */
      ctx.strokeStyle = "#b14cff";
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 242, 242);

      /* White circular paw medallion */
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#3a1d5c";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 128, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Rainbow paw print */
      var toes = [
        { x: 86, y: 106, r: 16, color: "#b14cff" },
        { x: 114, y: 86, r: 16, color: "#5a4cff" },
        { x: 146, y: 88, r: 16, color: "#2f8cff" },
        { x: 172, y: 110, r: 15, color: "#2ec45a" }
      ];
      var i;
      for (i = 0; i < toes.length; i++) {
        ctx.fillStyle = toes[i].color;
        ctx.beginPath();
        ctx.arc(toes[i].x, toes[i].y, toes[i].r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.ellipse(128, 150, 36, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      var tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeStarTexture() {
      var canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      var ctx = canvas.getContext("2d");
      ctx.translate(32, 32);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      var i;
      for (i = 0; i < 10; i++) {
        var r = i % 2 === 0 ? 28 : 12;
        var a = (i * Math.PI) / 5 - Math.PI / 2;
        var x = Math.cos(a) * r;
        var y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      var tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeHeartTexture() {
      var canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(32, 54);
      ctx.bezierCurveTo(10, 38, 6, 18, 18, 12);
      ctx.bezierCurveTo(26, 8, 32, 16, 32, 20);
      ctx.bezierCurveTo(32, 16, 38, 8, 46, 12);
      ctx.bezierCurveTo(58, 18, 54, 38, 32, 54);
      ctx.closePath();
      ctx.fill();
      var tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makePopLabelTexture(text, bgColor) {
      var canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 112;
      var ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, 256, 112);

      /* Rounded pill */
      var x = 14, y = 16, w = 228, h = 76, rad = 38;
      ctx.fillStyle = bgColor || "#ffffff";
      ctx.strokeStyle = "#3a1d5c";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3a1d5c";
      ctx.font = '900 44px "Chalkboard SE", "Comic Sans MS", "Trebuchet MS", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 128, 56);

      var tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    /* ---------- Disposal helpers ---------- */
    function disposeGroup(group) {
      while (group.children.length > 0) {
        var child = group.children[0];
        group.remove(child);
        child.traverse(function (obj) {
          if (obj.geometry && obj.geometry.dispose) {
            obj.geometry.dispose();
          }
          if (obj.material) {
            var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            var i;
            for (i = 0; i < mats.length; i++) {
              var m = mats[i];
              if (m.map && m.map !== boxSideTex && m.map !== boxTopTex && m.map !== starTex && m.map !== heartTex) {
                if (m.map.dispose) m.map.dispose();
              }
              if (m.dispose) m.dispose();
            }
          }
        });
      }
    }

    /* ---------- Sculpted 3D Asset Builders ---------- */
    function buildRoundedPlatform(width, depth, height, radius) {
      var shape = new THREE.Shape();
      var hw = width / 2;
      var hd = depth / 2;
      var r = Math.min(radius, hw * 0.6, hd * 0.6);
      shape.moveTo(-hw + r, -hd);
      shape.lineTo(hw - r, -hd);
      shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
      shape.lineTo(hw, hd - r);
      shape.quadraticCurveTo(hw, hd, hw - r, hd);
      shape.lineTo(-hw + r, hd);
      shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
      shape.lineTo(-hw, -hd + r);
      shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

      var extrude = new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.16,
        bevelSegments: 3,
        curveSegments: 10
      });
      extrude.rotateX(Math.PI / 2);
      return extrude;
    }

    function buildCloudMesh(scale) {
      var g = new THREE.Group();
      var mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.85,
        metalness: 0.0,
        emissive: 0xffeef8,
        emissiveIntensity: 0.12
      });
      var puffs = [
        [0, 0.15, 0, 0.95],
        [-0.8, 0.0, 0.05, 0.72],
        [0.82, 0.02, -0.04, 0.74],
        [-0.36, 0.42, -0.1, 0.66],
        [0.4, 0.36, 0.1, 0.62]
      ];
      var i;
      for (i = 0; i < puffs.length; i++) {
        var p = puffs[i];
        var m = new THREE.Mesh(new THREE.SphereGeometry(p[3], 14, 12), mat);
        m.position.set(p[0], p[1], p[2]);
        g.add(m);
      }
      g.scale.setScalar(scale || 1);
      return g;
    }

    function buildTreeMesh(foliageColor) {
      var g = new THREE.Group();
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0xa66b43, roughness: 0.85 });
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.05, 10), trunkMat);
      trunk.position.y = 0.52;
      trunk.castShadow = true;
      g.add(trunk);

      var leafMat = new THREE.MeshStandardMaterial({
        color: foliageColor,
        roughness: 0.62,
        emissive: foliageColor,
        emissiveIntensity: 0.08
      });
      var blobs = [
        [0, 1.25, 0, 0.62],
        [-0.34, 1.05, 0.2, 0.44],
        [0.34, 1.08, -0.16, 0.45],
        [0.06, 1.56, 0.05, 0.42]
      ];
      var i;
      for (i = 0; i < blobs.length; i++) {
        var b = blobs[i];
        var s = new THREE.Mesh(new THREE.SphereGeometry(b[3], 14, 12), leafMat);
        s.position.set(b[0], b[1], b[2]);
        s.castShadow = true;
        g.add(s);
      }
      return g;
    }

    function buildMushroomMesh(capColor) {
      var g = new THREE.Group();
      var stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.17, 0.38, 10),
        new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.8 })
      );
      stem.position.y = 0.19;
      stem.castShadow = true;
      g.add(stem);

      var cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
        new THREE.MeshStandardMaterial({
          color: capColor,
          roughness: 0.45,
          emissive: capColor,
          emissiveIntensity: 0.1
        })
      );
      cap.position.y = 0.32;
      cap.castShadow = true;
      g.add(cap);

      var spotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
      var spots = [
        [0.14, 0.52, 0.14],
        [-0.17, 0.48, 0.1],
        [0.02, 0.57, -0.15]
      ];
      var i;
      for (i = 0; i < spots.length; i++) {
        var dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), spotMat);
        dot.position.set(spots[i][0], spots[i][1], spots[i][2]);
        g.add(dot);
      }
      return g;
    }

    function buildFlowerMesh(petalColor) {
      var g = new THREE.Group();
      var stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.04, 0.34, 6),
        new THREE.MeshStandardMaterial({ color: 0x2ec45a, roughness: 0.8 })
      );
      stem.position.y = 0.17;
      g.add(stem);

      var head = new THREE.Group();
      head.position.y = 0.36;
      var petalMat = new THREE.MeshStandardMaterial({
        color: petalColor,
        roughness: 0.45,
        emissive: petalColor,
        emissiveIntensity: 0.12
      });
      var i;
      for (i = 0; i < 5; i++) {
        var a = (i / 5) * Math.PI * 2;
        var p = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), petalMat);
        p.scale.set(1, 0.45, 1);
        p.position.set(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14);
        head.add(p);
      }
      var center = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xffd60a, roughness: 0.35, emissive: 0xffb700, emissiveIntensity: 0.18 })
      );
      head.add(center);
      g.add(head);
      return g;
    }

    function buildButterflyMesh(colorA, colorB) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(
        THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.04, 0.18, 4, 8) : new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8),
        new THREE.MeshStandardMaterial({ color: 0x3a1d5c, roughness: 0.6 })
      );
      body.rotation.x = Math.PI / 2;
      g.add(body);

      var wingMatA = new THREE.MeshStandardMaterial({
        color: colorA,
        roughness: 0.35,
        emissive: colorA,
        emissiveIntensity: 0.2,
        side: THREE.DoubleSide
      });
      var wingMatB = new THREE.MeshStandardMaterial({
        color: colorB,
        roughness: 0.35,
        emissive: colorB,
        emissiveIntensity: 0.2,
        side: THREE.DoubleSide
      });

      var leftWing = new THREE.Group();
      var lw1 = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12), wingMatA);
      lw1.rotation.x = -Math.PI / 2;
      lw1.position.set(-0.15, 0, -0.05);
      var lw2 = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), wingMatB);
      lw2.rotation.x = -Math.PI / 2;
      lw2.position.set(-0.12, 0, 0.1);
      leftWing.add(lw1, lw2);

      var rightWing = new THREE.Group();
      var rw1 = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12), wingMatA);
      rw1.rotation.x = -Math.PI / 2;
      rw1.position.set(0.15, 0, -0.05);
      var rw2 = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), wingMatB);
      rw2.rotation.x = -Math.PI / 2;
      rw2.position.set(0.12, 0, 0.1);
      rightWing.add(rw1, rw2);

      g.add(leftWing, rightWing);
      g.userData.leftWing = leftWing;
      g.userData.rightWing = rightWing;
      return g;
    }

    function buildGiantRainbow(spanRadius) {
      var g = new THREE.Group();
      var tube = 0.26;
      var i;
      for (i = 0; i < RAINBOW_HEX.length; i++) {
        var r = spanRadius - i * (tube * 1.85);
        if (r < 1.2) break;
        var geom = new THREE.TorusGeometry(r, tube, 14, 48, Math.PI);
        var mat = new THREE.MeshStandardMaterial({
          color: RAINBOW_HEX[i],
          roughness: 0.3,
          metalness: 0.05,
          emissive: RAINBOW_HEX[i],
          emissiveIntensity: 0.24
        });
        var arc = new THREE.Mesh(geom, mat);
        g.add(arc);
      }

      /* Fluffy end clouds anchoring the rainbow */
      var leftCloud = buildCloudMesh(1.45);
      leftCloud.position.set(-spanRadius + 0.9, -0.1, 0.2);
      var rightCloud = buildCloudMesh(1.45);
      rightCloud.position.set(spanRadius - 0.9, -0.1, 0.2);
      g.add(leftCloud, rightCloud);

      return g;
    }

    /* Sculpted adorable 3D Rainbow Cat */
    function buildCatMesh(hexColor) {
      var catRoot = new THREE.Group();
      var furColor = new THREE.Color(hexColor || "#b14cff");

      var furMat = new THREE.MeshStandardMaterial({
        color: furColor,
        roughness: 0.52,
        metalness: 0.02,
        emissive: furColor,
        emissiveIntensity: 0.04
      });
      var creamMat = new THREE.MeshStandardMaterial({
        color: 0xfffaf2,
        roughness: 0.55
      });
      var pinkMat = new THREE.MeshStandardMaterial({
        color: 0xff8ab8,
        roughness: 0.45,
        emissive: 0xff6da6,
        emissiveIntensity: 0.1
      });
      var noseMat = new THREE.MeshStandardMaterial({
        color: 0xff4785,
        roughness: 0.3
      });
      var eyeWhiteMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.15,
        emissive: 0xffffff,
        emissiveIntensity: 0.15
      });
      var pupilMat = new THREE.MeshStandardMaterial({
        color: 0x261042,
        roughness: 0.1
      });
      var whiskerMat = new THREE.MeshStandardMaterial({
        color: 0x3a1d5c,
        roughness: 0.5
      });
      var goldMat = new THREE.MeshStandardMaterial({
        color: 0xffd60a,
        roughness: 0.22,
        metalness: 0.55,
        emissive: 0xffaa00,
        emissiveIntensity: 0.15
      });

      /* Cozy cushion under cat */
      var cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.72, 0.18, 20),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })
      );
      cushion.position.y = 0.09;
      cushion.receiveShadow = true;
      catRoot.add(cushion);

      var catBodyGroup = new THREE.Group();
      catBodyGroup.position.y = 0.18;
      catRoot.add(catBodyGroup);

      /* Chubby torso */
      var torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), furMat);
      torso.scale.set(0.95, 1.05, 0.88);
      torso.position.y = 0.44;
      torso.castShadow = true;
      catBodyGroup.add(torso);

      /* Soft cream belly */
      var belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), creamMat);
      belly.scale.set(0.9, 1.0, 0.55);
      belly.position.set(0, 0.38, 0.29);
      catBodyGroup.add(belly);

      /* Back haunches */
      var haunchL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), furMat);
      haunchL.position.set(-0.32, 0.22, -0.05);
      haunchL.castShadow = true;
      var haunchR = haunchL.clone();
      haunchR.position.x = 0.32;
      catBodyGroup.add(haunchL, haunchR);

      /* Cute front paws */
      var pawL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), creamMat);
      pawL.scale.set(0.9, 0.72, 1.25);
      pawL.position.set(-0.2, 0.11, 0.35);
      pawL.castShadow = true;
      var pawR = pawL.clone();
      pawR.position.x = 0.2;
      catBodyGroup.add(pawL, pawR);

      /* Tiny pink toe pads on side paws */
      var toeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), pinkMat);
      toeL.position.set(-0.2, 0.1, 0.49);
      var toeR = toeL.clone();
      toeR.position.x = 0.2;
      catBodyGroup.add(toeL, toeR);

      /* Collar & gold bell */
      var collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.31, 0.055, 10, 24),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.82, 0.03);
      catBodyGroup.add(collar);

      var bell = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), goldMat);
      bell.position.set(0, 0.77, 0.35);
      catBodyGroup.add(bell);

      /* Animated wagging curved tail */
      var tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0.26, -0.34);
      var tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.14, -0.32),
        new THREE.Vector3(0.06, 0.48, -0.44),
        new THREE.Vector3(0.02, 0.82, -0.3)
      ]);
      var tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.095, 10, false), furMat);
      tailMesh.castShadow = true;
      var tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), creamMat);
      tailTip.position.set(0.02, 0.82, -0.3);
      tailGroup.add(tailMesh, tailTip);
      catBodyGroup.add(tailGroup);

      /* Oversized Kawaii Head tilted gently upward toward the player */
      var headGroup = new THREE.Group();
      headGroup.position.set(0, 1.18, 0.04);
      headGroup.rotation.x = -0.18;
      catBodyGroup.add(headGroup);

      var head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 18), furMat);
      head.scale.set(1.08, 0.96, 0.98);
      head.castShadow = true;
      headGroup.add(head);

      /* Pointy ears + pink inner ears */
      function makeEar(sign) {
        var eg = new THREE.Group();
        eg.position.set(sign * 0.32, 0.38, -0.02);
        eg.rotation.z = -sign * 0.28;
        eg.rotation.x = 0.08;
        var outer = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 14), furMat);
        outer.position.y = 0.14;
        outer.castShadow = true;
        var inner = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.28, 12), pinkMat);
        inner.position.set(0, 0.12, 0.075);
        eg.add(outer, inner);
        return eg;
      }
      headGroup.add(makeEar(-1), makeEar(1));

      /* Big glossy expressive eyes */
      var eyesGroup = new THREE.Group();
      headGroup.add(eyesGroup);

      function makeEye(sign) {
        var eg = new THREE.Group();
        eg.position.set(sign * 0.2, 0.06, 0.43);
        eg.rotation.y = sign * 0.2;

        var sclera = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), eyeWhiteMat);
        sclera.scale.set(0.95, 1.12, 0.55);
        eg.add(sclera);

        var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), pupilMat);
        pupil.scale.set(0.95, 1.1, 0.55);
        pupil.position.set(0, -0.005, 0.045);
        eg.add(pupil);

        var shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeWhiteMat);
        shine1.position.set(-0.032, 0.038, 0.088);
        var shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeWhiteMat);
        shine2.position.set(0.032, -0.034, 0.088);
        eg.add(shine1, shine2);

        return eg;
      }
      eyesGroup.add(makeEye(-1), makeEye(1));

      /* Rosy cheeks */
      var blushL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), pinkMat);
      blushL.scale.set(1.2, 0.65, 0.35);
      blushL.position.set(-0.34, -0.08, 0.38);
      var blushR = blushL.clone();
      blushR.position.x = 0.34;
      headGroup.add(blushL, blushR);

      /* Cute cream muzzle puffs */
      var muzzL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), creamMat);
      muzzL.scale.set(1.05, 0.85, 0.8);
      muzzL.position.set(-0.09, -0.11, 0.44);
      var muzzR = muzzL.clone();
      muzzR.position.x = 0.09;
      headGroup.add(muzzL, muzzR);

      /* Pink nose */
      var nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), noseMat);
      nose.scale.set(1.25, 0.88, 0.8);
      nose.position.set(0, -0.045, 0.515);
      headGroup.add(nose);

      /* Whiskers (3 each side) */
      var side, wIdx;
      for (side = -1; side <= 1; side += 2) {
        for (wIdx = -1; wIdx <= 1; wIdx++) {
          var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.3, 6), whiskerMat);
          wh.rotation.z = Math.PI / 2 + side * wIdx * 0.16;
          wh.rotation.y = -side * 0.2;
          wh.position.set(side * 0.35, -0.09 + wIdx * 0.045, 0.4);
          headGroup.add(wh);
        }
      }

      /* Tiny golden sparkle crown/star accent on top of head */
      var crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
      crownStar.position.set(0, 0.53, 0.08);
      crownStar.rotation.y = Math.PI / 4;
      headGroup.add(crownStar);

      /* Cute curved smile arcs under nose */
      var smileL = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 12, Math.PI), whiskerMat);
      smileL.rotation.z = Math.PI;
      smileL.position.set(-0.052, -0.135, 0.495);
      var smileR = smileL.clone();
      smileR.position.x = 0.052;
      headGroup.add(smileL, smileR);

      catBodyGroup.scale.setScalar(1.14);

      catRoot.userData = {
        bodyGroup: catBodyGroup,
        headGroup: headGroup,
        eyesGroup: eyesGroup,
        tailGroup: tailGroup,
        crownStar: crownStar,
        blinkTimer: 1.5 + Math.random() * 2.5,
        hopTimer: 0
      };

      return catRoot;
    }

    /* Sculpted 3D Miniature Rainbow (for Rainbow bonus tile!) */
    function buildMiniRainbowMesh() {
      var g = new THREE.Group();
      var cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.72, 0.16, 20),
        new THREE.MeshStandardMaterial({ color: 0xe3f6ff, roughness: 0.65 })
      );
      cushion.position.y = 0.08;
      g.add(cushion);

      var archGroup = new THREE.Group();
      archGroup.position.y = 0.42;
      var colors = ["#ff4d4d", "#ff9a1f", "#ffd60a", "#2ec45a", "#2f8cff", "#b14cff"];
      var i;
      for (i = 0; i < colors.length; i++) {
        var r = 0.62 - i * 0.085;
        var arc = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.048, 10, 28, Math.PI),
          new THREE.MeshStandardMaterial({
            color: colors[i],
            roughness: 0.25,
            emissive: colors[i],
            emissiveIntensity: 0.3
          })
        );
        arc.castShadow = true;
        archGroup.add(arc);
      }

      var cL = buildCloudMesh(0.28);
      cL.position.set(-0.52, -0.02, 0);
      var cR = buildCloudMesh(0.28);
      cR.position.set(0.52, -0.02, 0);
      archGroup.add(cL, cR);

      g.add(archGroup);
      g.userData.archGroup = archGroup;
      return g;
    }

    /* Cute low empty cushion + tiny pastel yarn ball */
    function buildEmptyRevealMesh() {
      var g = new THREE.Group();
      var mat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.68, 0.12, 20),
        new THREE.MeshStandardMaterial({ color: 0xeae1f5, roughness: 0.85 })
      );
      mat.position.y = 0.06;
      mat.receiveShadow = true;
      g.add(mat);

      /* Little empty cat bowl */
      var bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.38, 0.16, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4c2eb, roughness: 0.5 })
      );
      bowl.position.set(0, 0.18, 0);
      g.add(bowl);

      var hollow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.05, 16),
        new THREE.MeshStandardMaterial({ color: 0x9b82bd, roughness: 0.85 })
      );
      hollow.position.set(0, 0.245, 0);
      g.add(hollow);

      return g;
    }

    /* Interactive 3D Mystery Gift Box */
    function buildMysteryBox(index) {
      var rootGroup = new THREE.Group();

      /* Soft stone garden pad */
      var pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.82, 0.12, 22),
        new THREE.MeshStandardMaterial({ color: 0xfff8ef, roughness: 0.8 })
      );
      pad.position.y = 0.06;
      pad.receiveShadow = true;
      rootGroup.add(pad);

      /* Golden selection/hover ring */
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.84, 0.055, 10, 28),
        new THREE.MeshStandardMaterial({
          color: 0xffd60a,
          emissive: 0xffb700,
          emissiveIntensity: 0.65,
          roughness: 0.25,
          transparent: true,
          opacity: 0
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.14;
      rootGroup.add(ring);

      /* Closed gift box assembly */
      var boxGroup = new THREE.Group();
      boxGroup.position.y = 0.12;
      rootGroup.add(boxGroup);

      var sideMat = new THREE.MeshStandardMaterial({
        map: boxSideTex,
        roughness: 0.36,
        metalness: 0.05
      });
      var topMat = new THREE.MeshStandardMaterial({
        map: boxTopTex,
        roughness: 0.34,
        metalness: 0.04
      });
      var ribbonMat = new THREE.MeshStandardMaterial({
        color: 0xff5ca8,
        roughness: 0.28,
        metalness: 0.08,
        emissive: 0xff3c94,
        emissiveIntensity: 0.14
      });

      var base = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.94, 1.16), sideMat);
      base.position.y = 0.47;
      base.castShadow = true;
      base.receiveShadow = true;
      boxGroup.add(base);

      /* Cross satin ribbons on base */
      var ribA = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.95, 0.2), ribbonMat);
      ribA.position.y = 0.47;
      var ribB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 1.2), ribbonMat);
      ribB.position.y = 0.47;
      boxGroup.add(ribA, ribB);

      /* Separate lid group so it pops open! */
      var lidGroup = new THREE.Group();
      lidGroup.position.set(0, 0.94, 0);
      boxGroup.add(lidGroup);

      var lidMats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
      var lid = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 1.28), lidMats);
      lid.position.y = 0.12;
      lid.castShadow = true;
      lidGroup.add(lid);

      /* Cute 3D ribbon bow on top corner/center */
      var bowGroup = new THREE.Group();
      bowGroup.position.set(0, 0.28, 0);
      var loopGeom = new THREE.TorusGeometry(0.14, 0.052, 8, 16);
      var i;
      for (i = 0; i < 4; i++) {
        var loop = new THREE.Mesh(loopGeom, ribbonMat);
        loop.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
        loop.rotation.x = 0.65;
        loop.position.set(
          Math.cos((i * Math.PI) / 2 + Math.PI / 4) * 0.12,
          0.03,
          Math.sin((i * Math.PI) / 2 + Math.PI / 4) * 0.12
        );
        bowGroup.add(loop);
      }
      var knot = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xffd60a, roughness: 0.25, emissive: 0xffb700, emissiveIntensity: 0.18 })
      );
      knot.position.y = 0.04;
      bowGroup.add(knot);
      lidGroup.add(bowGroup);

      /* Reveal holder (cat / mini rainbow / empty bowl gets placed here) */
      var revealHolder = new THREE.Group();
      revealHolder.position.y = 0.12;
      rootGroup.add(revealHolder);

      /* Generous invisible tap hitbox sized to box height so front row never occludes back row */
      var hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 1.28, 1.56),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitbox.position.y = 0.64;
      hitbox.userData.tileIndex = index;
      rootGroup.add(hitbox);

      return {
        index: index,
        root: rootGroup,
        ring: ring,
        boxGroup: boxGroup,
        lidGroup: lidGroup,
        revealHolder: revealHolder,
        hitbox: hitbox,
        revealed: false,
        kind: "hidden",
        color: "",
        revealMesh: null,
        openAnim: 0,
        opening: false,
        wigglePhase: Math.random() * Math.PI * 2,
        wiggleBurst: 0
      };
    }

    /* ---------- Particle & Floating Pop Sprite System ---------- */
    function spawnBurst(pos, colors, count, shape) {
      var tex = shape === "heart" ? heartTex : starTex;
      var i;
      for (i = 0; i < count; i++) {
        var col = colors[i % colors.length];
        var mat = new THREE.SpriteMaterial({
          map: tex,
          color: col,
          transparent: true,
          opacity: 1,
          depthWrite: false
        });
        var sp = new THREE.Sprite(mat);
        sp.position.set(pos.x, pos.y + 0.75, pos.z);
        var angle = Math.random() * Math.PI * 2;
        var speed = 1.6 + Math.random() * 3.4;
        var up = 3.2 + Math.random() * 4.2;
        var size = 0.34 + Math.random() * 0.34;
        sp.scale.set(size, size, 1);
        particleGroup.add(sp);
        particles.push({
          sprite: sp,
          vx: Math.cos(angle) * speed,
          vy: up,
          vz: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.55,
          baseScale: size
        });
      }
    }

    function spawnPopText(pos, text, bgColor) {
      var tex = makePopLabelTexture(text, bgColor);
      var mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 1,
        depthTest: false
      });
      var sp = new THREE.Sprite(mat);
      sp.position.set(pos.x, pos.y + 2.3, pos.z);
      sp.scale.set(1.25, 0.56, 1);
      sp.renderOrder = 20;
      spriteGroup.add(sp);
      popSprites.push({
        sprite: sp,
        life: 0,
        maxLife: 0.85,
        startY: pos.y + 2.3
      });
    }

    /* ---------- Island & Board Construction ---------- */
    function computeGridShape(count, aspect) {
      var cols;
      if (aspect < 0.85) {
        /* Narrow portrait (Fold 8 cover, tall phones, iPad portrait) */
        cols = count <= 15 ? 3 : 4;
      } else if (aspect < 1.15) {
        /* Nearly square (Fold 8 inner screen) */
        if (count <= 9) cols = 3;
        else if (count <= 16) cols = 4;
        else cols = 5;
      } else {
        /* Landscape (iPad landscape, desktop) */
        if (count <= 9) cols = 3;
        else if (count <= 12) cols = 4;
        else if (count <= 15) cols = 5;
        else if (count <= 24) cols = 6;
        else cols = Math.ceil(Math.sqrt(count * 1.45));
      }
      var rows = Math.ceil(count / cols);
      return { cols: cols, rows: rows };
    }

    function positionSpots() {
      var count = spotEntries.length;
      if (!count) return;
      var i;
      for (i = 0; i < count; i++) {
        var r = Math.floor(i / layoutCols);
        var c = i % layoutCols;
        /* Center partial last row cleanly */
        var rowCount = r === layoutRows - 1 ? count - r * layoutCols : layoutCols;
        var x = (c - (rowCount - 1) / 2) * SPACING;
        var z = (r - (layoutRows - 1) / 2) * SPACING;
        spotEntries[i].root.position.set(x, 0, z);
      }
    }

    function rebuildEnvironment(level) {
      currentTheme = THEMES[(Math.max(1, level) - 1) % THEMES.length];

      /* Sky dome */
      if (skyDome) {
        scene.remove(skyDome);
        if (skyDome.geometry) skyDome.geometry.dispose();
        if (skyDome.material) {
          if (skyDome.material.map) skyDome.material.map.dispose();
          skyDome.material.dispose();
        }
      }
      skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(72, 24, 18),
        new THREE.MeshBasicMaterial({ map: makeSkyTexture(currentTheme), side: THREE.BackSide, depthWrite: false })
      );
      scene.add(skyDome);

      scene.fog = new THREE.Fog(currentTheme.fog, 30, 78);
      hemiLight.color.setHex(currentTheme.hemiSky);
      hemiLight.groundColor.setHex(currentTheme.hemiGround);
      sunLight.color.setHex(currentTheme.sunColor);
      sunLight.intensity = currentTheme.sunIntensity * 0.88;

      /* Clear previous island props */
      disposeGroup(islandGroup);
      clouds = [];
      butterflies = [];
      flowers = [];
      skyStars = [];

      var boardW = Math.max(1, layoutCols - 1) * SPACING + 2.4;
      var boardD = Math.max(1, layoutRows - 1) * SPACING + 2.4;
      var islandW = boardW + 2.6;
      var islandD = boardD + 2.4;

      /* Lush rounded grass top */
      var grassTex = makeGrassTexture(currentTheme);
      var grassGeo = buildRoundedPlatform(islandW, islandD, 0.55, 1.55);
      var grassMat = new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.78,
        metalness: 0.02
      });
      var grassTop = new THREE.Mesh(grassGeo, grassMat);
      grassTop.position.y = 0.02;
      grassTop.receiveShadow = true;
      islandGroup.add(grassTop);

      /* Terracotta cliff underside */
      var cliffTopGeo = buildRoundedPlatform(islandW - 0.5, islandD - 0.5, 1.25, 1.45);
      var cliffTop = new THREE.Mesh(
        cliffTopGeo,
        new THREE.MeshStandardMaterial({ color: currentTheme.cliffTop, roughness: 0.9 })
      );
      cliffTop.position.y = -0.58;
      islandGroup.add(cliffTop);

      var cliffBotGeo = buildRoundedPlatform(islandW - 1.9, islandD - 1.9, 1.45, 1.25);
      var cliffBot = new THREE.Mesh(
        cliffBotGeo,
        new THREE.MeshStandardMaterial({ color: currentTheme.cliffBot, roughness: 0.95 })
      );
      cliffBot.position.y = -1.78;
      islandGroup.add(cliffBot);

      /* Perimeter decorations (trees, mushrooms, flowers — guaranteed outside box grid!) */
      var hx = islandW / 2 - 0.55;
      var hz = islandD / 2 - 0.55;

      var treeSpots = [
        [-hx, -hz + 0.1, 1.05],
        [hx, -hz + 0.1, 1.0],
        [-hx + 0.15, hz - 0.35, 0.85],
        [hx - 0.15, hz - 0.35, 0.88]
      ];
      var i;
      for (i = 0; i < treeSpots.length; i++) {
        var ts = treeSpots[i];
        var tree = buildTreeMesh(currentTheme.treeColors[i % currentTheme.treeColors.length]);
        tree.position.set(ts[0], 0, ts[1]);
        tree.scale.setScalar(ts[2]);
        tree.rotation.y = i * 1.4;
        islandGroup.add(tree);
      }

      /* Cute mushrooms around edges */
      var mushSpots = [
        [-hx + 1.0, -hz - 0.05, 0.9],
        [hx - 1.0, -hz - 0.05, 0.85],
        [-hx - 0.05, 0.2, 0.8],
        [hx + 0.05, -0.3, 0.82]
      ];
      for (i = 0; i < mushSpots.length; i++) {
        var ms = mushSpots[i];
        var mush = buildMushroomMesh(i % 2 === 0 ? currentTheme.mushroomCap : RAINBOW_HEX[(i * 2 + level) % RAINBOW_HEX.length]);
        mush.position.set(ms[0], 0, ms[1]);
        mush.scale.setScalar(ms[2]);
        islandGroup.add(mush);
      }

      /* Meadow flowers along perimeter */
      var flowerCount = 14;
      for (i = 0; i < flowerCount; i++) {
        var side = i % 4;
        var t = ((Math.floor(i / 4) + 0.5) / Math.ceil(flowerCount / 4)) * 2 - 1;
        var fx = 0, fz = 0;
        if (side === 0) { fx = t * (hx - 1.1); fz = -hz - 0.08; }
        else if (side === 1) { fx = t * (hx - 1.1); fz = hz + 0.08; }
        else if (side === 2) { fx = -hx - 0.05; fz = t * (hz - 1.0); }
        else { fx = hx + 0.05; fz = t * (hz - 1.0); }
        var fl = buildFlowerMesh(RAINBOW_HEX[i % RAINBOW_HEX.length]);
        fl.position.set(fx, 0, fz);
        fl.userData.phase = i * 0.9;
        islandGroup.add(fl);
        flowers.push(fl);
      }

      /* Giant 3D Rainbow Arch spanning proudly behind the island */
      var archSpan = Math.max(5.2, islandW * 0.56);
      giantRainbowGroup = buildGiantRainbow(archSpan);
      giantRainbowGroup.position.set(0, -0.65, -hz - 1.9);
      islandGroup.add(giantRainbowGroup);

      /* Fluffy drifting 3D clouds in the sky around and below */
      var cloudSpecs = [
        [-archSpan - 3.5, 3.8, -hz - 5.5, 1.4, 0.22],
        [archSpan + 3.2, 4.6, -hz - 6.0, 1.55, 0.18],
        [-archSpan - 1.8, -2.5, 1.5, 1.25, 0.15],
        [archSpan + 2.0, -2.2, 2.5, 1.3, 0.16],
        [0, 6.2, -hz - 9.0, 1.75, 0.12],
        [-3.5, -3.2, hz + 3.5, 1.1, 0.2]
      ];
      for (i = 0; i < cloudSpecs.length; i++) {
        var cs = cloudSpecs[i];
        var cl = buildCloudMesh(cs[3]);
        cl.position.set(cs[0], cs[1], cs[2]);
        cl.userData = { baseX: cs[0], baseY: cs[1], speed: cs[4], phase: i * 1.3 };
        islandGroup.add(cl);
        clouds.push(cl);
      }

      /* Fluttering 3D rainbow butterflies */
      for (i = 0; i < 4; i++) {
        var bf = buildButterflyMesh(
          RAINBOW_HEX[(i * 2) % RAINBOW_HEX.length],
          RAINBOW_HEX[(i * 2 + 2) % RAINBOW_HEX.length]
        );
        bf.userData.radiusX = hx + 0.5 + (i % 2) * 0.8;
        bf.userData.radiusZ = hz + 0.4 + ((i + 1) % 2) * 0.7;
        bf.userData.height = 1.65 + (i % 3) * 0.55;
        bf.userData.speed = 0.34 + i * 0.08;
        bf.userData.phase = (i * Math.PI) / 2;
        islandGroup.add(bf);
        butterflies.push(bf);
      }

      /* Twinkling floating 3D sky stars */
      for (i = 0; i < 20; i++) {
        var starMat = new THREE.SpriteMaterial({
          map: starTex,
          color: i % 3 === 0 ? 0xffd60a : (i % 3 === 1 ? 0xffffff : 0xffb3ec),
          transparent: true,
          opacity: currentTheme.starBoost,
          depthWrite: false
        });
        var star = new THREE.Sprite(starMat);
        var ang = (i / 20) * Math.PI * 2;
        var rad = archSpan + 2 + (i % 4) * 2.1;
        star.position.set(Math.cos(ang) * rad, 3.2 + (i % 5) * 1.6, Math.sin(ang) * rad - 3.0);
        var sc = 0.36 + (i % 3) * 0.16;
        star.scale.set(sc, sc, 1);
        star.userData = { baseScale: sc, phase: i * 0.8, baseOpacity: currentTheme.starBoost };
        islandGroup.add(star);
        skyStars.push(star);
      }
    }

    function updateCameraFraming(immediate) {
      var rect = container.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width || root.innerWidth));
      var h = Math.max(1, Math.round(rect.height || root.innerHeight));

      if (w !== lastWidth || h !== lastHeight) {
        lastWidth = w;
        lastHeight = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }

      /* Reflow grid if aspect category changed */
      var desired = computeGridShape(Math.max(1, tilesMeta.length), w / h);
      if (spotEntries.length && (desired.cols !== layoutCols || desired.rows !== layoutRows)) {
        layoutCols = desired.cols;
        layoutRows = desired.rows;
        positionSpots();
        rebuildEnvironment(currentLevel);
      }

      /* Measure HUD top & bottom overlays so the 3D board always frames cleanly between them */
      var hudTopEl = document.querySelector(".rc-chrome-top");
      var hudBotEl = document.querySelector(".rc-chrome-bottom");
      var topPad = hudTopEl ? hudTopEl.getBoundingClientRect().bottom + 8 : 110;
      var botPad = hudBotEl ? (h - hudBotEl.getBoundingClientRect().top) + 10 : 88;
      topPad = Math.max(76, Math.min(h * 0.34, topPad));
      botPad = Math.max(58, Math.min(h * 0.24, botPad));

      var safeV = Math.max(0.46, (h - topPad - botPad) / h);
      var safeH = w < 440 ? 0.9 : 0.86;

      var vFov = (camera.fov * Math.PI) / 180;
      var hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);

      var boardHalfW = ((layoutCols - 1) * SPACING) / 2 + 1.05;
      var boardHalfD = ((layoutRows - 1) * SPACING) / 2 + 1.15;

      var elev = baseElevation;
      var projHalfH = boardHalfD * Math.sin(elev) + 1.25 * Math.cos(elev);
      var projHalfW = boardHalfW * 1.06;

      var distH = projHalfW / (Math.tan(hFov / 2) * safeH);
      var distV = projHalfH / (Math.tan(vFov / 2) * safeV);
      targetCameraDist = Math.max(9.2, Math.max(distH, distV) * 1.05);

      /* Shift visual center slightly downward to compensate for taller top HUD vs bottom bar */
      var offsetPx = Math.round((botPad - topPad) * 0.44);
      camera.setViewOffset(w, h, 0, offsetPx, w, h);

      if (immediate) {
        cameraDist = targetCameraDist;
        applyCameraPosition();
      }
    }

    function applyCameraPosition() {
      var yaw = baseAzimuth + orbitYaw;
      var elev = Math.max(0.44, Math.min(1.18, baseElevation + orbitPitch));
      var horiz = Math.cos(elev) * cameraDist;
      camera.position.set(
        lookTarget.x + Math.sin(yaw) * horiz,
        lookTarget.y + Math.sin(elev) * cameraDist,
        lookTarget.z + Math.cos(yaw) * horiz
      );
      camera.lookAt(lookTarget);
    }

    function buildBoard(state) {
      currentLevel = state.level || 1;
      tilesMeta = state.tiles || [];
      hoveredIndex = -1;
      celebrateTimer = 0;

      var rect = container.getBoundingClientRect();
      var aspect = Math.max(1, rect.width || root.innerWidth) / Math.max(1, rect.height || root.innerHeight);
      var shape = computeGridShape(tilesMeta.length, aspect);
      layoutCols = shape.cols;
      layoutRows = shape.rows;

      disposeGroup(boardGroup);
      disposeGroup(particleGroup);
      disposeGroup(spriteGroup);
      particles = [];
      popSprites = [];
      spotEntries = [];
      hitTargets = [];

      rebuildEnvironment(currentLevel);

      var i;
      for (i = 0; i < tilesMeta.length; i++) {
        var entry = buildMysteryBox(i);
        boardGroup.add(entry.root);
        spotEntries.push(entry);
        hitTargets.push(entry.hitbox);
      }
      positionSpots();

      /* Sync any already-revealed tiles */
      for (i = 0; i < tilesMeta.length; i++) {
        if (tilesMeta[i].revealed) {
          revealSpot(i, tilesMeta[i], false);
        }
      }

      targetYaw = 0;
      targetPitch = 0;
      updateCameraFraming(true);
    }

    function revealSpot(index, tile, animate) {
      var entry = spotEntries[index];
      if (!entry || entry.revealed) return;
      entry.revealed = true;
      entry.kind = tile.kind;
      entry.color = tile.color || "";
      entry.opening = !!animate;
      entry.openAnim = animate ? 0 : 1;

      /* Hide the closed box immediately if non-animated */
      if (!animate) {
        entry.boxGroup.visible = false;
      }

      var mesh = null;
      if (tile.kind === "cat") {
        mesh = buildCatMesh(tile.color);
      } else if (tile.kind === "rainbow") {
        mesh = buildMiniRainbowMesh();
      } else {
        mesh = buildEmptyRevealMesh();
        entry.hitbox.scale.set(0.85, 0.35, 0.85);
        entry.hitbox.position.y = 0.22;
      }

      if (animate) {
        mesh.scale.setScalar(0.05);
      }
      entry.revealHolder.add(mesh);
      entry.revealMesh = mesh;

      if (animate) {
        var pos = entry.root.position;
        if (tile.kind === "cat") {
          spawnBurst(pos, [tile.color || "#ffd60a", "#ffffff", "#ffd60a", "#ff85c0"], 26, "star");
          spawnBurst(pos, [tile.color || "#ff4d6d", "#ff99cc"], 10, "heart");
          spawnPopText(pos, "+5!", "#fff8d4");
        } else if (tile.kind === "rainbow") {
          spawnBurst(pos, RAINBOW_HEX, 34, "star");
          spawnPopText(pos, "Rainbow!", "#f6e9ff");
        } else {
          spawnBurst(pos, ["#ffffff", "#e5d9f2", "#ffd6eb"], 12, "star");
        }
      }
    }

    function bounceSpot(index) {
      var entry = spotEntries[index];
      if (!entry) return;
      if (entry.kind === "cat" && entry.revealMesh && entry.revealMesh.userData) {
        entry.revealMesh.userData.hopTimer = 0.65;
        spawnBurst(entry.root.position, [entry.color || "#ff85c0", "#ffffff"], 10, "heart");
      } else {
        entry.wiggleBurst = 0.4;
      }
    }

    function celebrateWin() {
      celebrateTimer = 3.2;
      var i;
      for (i = 0; i < spotEntries.length; i++) {
        var e = spotEntries[i];
        if (e.kind === "cat") {
          spawnBurst(e.root.position, RAINBOW_HEX, 24, "star");
        }
      }
      spawnPopText(new THREE.Vector3(0, 1.3, 0), "+5 Bonus!", "#e9ffe8");
    }

    function syncState(state, justIndex) {
      tilesMeta = state.tiles || [];
      lockedInput = state.phase !== "play";
      if (spotEntries.length !== tilesMeta.length || state.level !== currentLevel) {
        buildBoard(state);
        return;
      }
      var i;
      for (i = 0; i < tilesMeta.length; i++) {
        var t = tilesMeta[i];
        if (t.revealed && !spotEntries[i].revealed) {
          revealSpot(i, t, i === justIndex);
        }
      }
      if (state.phase === "win") {
        celebrateWin();
      }
    }

    function resetCamera() {
      targetYaw = 0;
      targetPitch = 0;
      updateCameraFraming(false);
    }

    function setPaused(next) {
      paused = !!next;
    }

    /* ---------- Pointer & Raycast Handling ---------- */
    function hitTest(clientX, clientY) {
      var rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return -1;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      var hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0 && hits[0].object && hits[0].object.userData) {
        return hits[0].object.userData.tileIndex;
      }
      return -1;
    }

    function onPointerDown(ev) {
      if (ev.button && ev.button !== 0) return;
      pointerDown = true;
      activePointerId = ev.pointerId;
      downX = lastX = ev.clientX;
      downY = lastY = ev.clientY;
      dragged = false;
      try {
        renderer.domElement.setPointerCapture(ev.pointerId);
      } catch (err) {
        /* ignore */
      }
      if (!lockedInput) {
        var idx = hitTest(ev.clientX, ev.clientY);
        hoveredIndex = idx;
      }
    }

    function onPointerMove(ev) {
      if (pointerDown && ev.pointerId === activePointerId) {
        var dx = ev.clientX - lastX;
        var dy = ev.clientY - lastY;
        lastX = ev.clientX;
        lastY = ev.clientY;
        var totalMove = Math.hypot(ev.clientX - downX, ev.clientY - downY);
        if (totalMove > TAP_SLOP_PX) {
          dragged = true;
          hoveredIndex = -1;
        }
        if (dragged) {
          targetYaw = Math.max(-0.78, Math.min(0.78, targetYaw - dx * 0.0065));
          targetPitch = Math.max(-0.28, Math.min(0.35, targetPitch + dy * 0.0045));
        }
        return;
      }
      if (ev.pointerType === "mouse" && !lockedInput) {
        var idx = hitTest(ev.clientX, ev.clientY);
        if (idx !== hoveredIndex) {
          hoveredIndex = idx;
          renderer.domElement.style.cursor = idx >= 0 ? "pointer" : "grab";
          onHoverChange(idx);
        }
      }
    }

    function onPointerUp(ev) {
      if (!pointerDown || ev.pointerId !== activePointerId) return;
      pointerDown = false;
      activePointerId = null;
      try {
        renderer.domElement.releasePointerCapture(ev.pointerId);
      } catch (err) {
        /* ignore */
      }
      if (!dragged) {
        var idx = hitTest(ev.clientX, ev.clientY);
        if (idx >= 0) {
          onTapTile(idx);
        }
      }
      hoveredIndex = -1;
    }

    function onPointerCancel() {
      pointerDown = false;
      activePointerId = null;
      dragged = false;
      hoveredIndex = -1;
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerCancel);

    /* ---------- Animation Loop ---------- */
    var clock = new THREE.Clock();
    var rafId = 0;

    function animate() {
      rafId = root.requestAnimationFrame(animate);
      if (paused || (document.hidden && !celebrateTimer)) return;

      var dt = Math.min(0.05, clock.getDelta());
      var elapsed = clock.elapsedTime;
      var motionScale = reducedMotion ? 0.25 : 1.0;

      /* Smooth camera orbit & celebratory glide */
      if (celebrateTimer > 0) {
        celebrateTimer = Math.max(0, celebrateTimer - dt);
        if (!reducedMotion && !pointerDown) {
          targetYaw = Math.sin(elapsed * 2.2) * 0.24;
        }
      }
      orbitYaw += (targetYaw - orbitYaw) * Math.min(1, dt * 8);
      orbitPitch += (targetPitch - orbitPitch) * Math.min(1, dt * 8);
      cameraDist += (targetCameraDist - cameraDist) * Math.min(1, dt * 6);
      applyCameraPosition();

      /* Living sky clouds */
      var i;
      for (i = 0; i < clouds.length; i++) {
        var cl = clouds[i];
        var cd = cl.userData;
        cl.position.x = cd.baseX + Math.sin(elapsed * cd.speed + cd.phase) * 1.4 * motionScale;
        cl.position.y = cd.baseY + Math.cos(elapsed * cd.speed * 1.3 + cd.phase) * 0.22 * motionScale;
      }

      /* Swaying meadow flowers */
      for (i = 0; i < flowers.length; i++) {
        var fl = flowers[i];
        fl.rotation.z = Math.sin(elapsed * 2.1 + fl.userData.phase) * 0.1 * motionScale;
      }

      /* Fluttering 3D butterflies */
      for (i = 0; i < butterflies.length; i++) {
        var bf = butterflies[i];
        var bd = bf.userData;
        var a = elapsed * bd.speed * motionScale + bd.phase;
        var bx = Math.cos(a) * bd.radiusX;
        var bz = Math.sin(a) * bd.radiusZ;
        var by = bd.height + Math.sin(elapsed * 2.6 + bd.phase) * 0.35;
        bf.position.set(bx, by, bz);
        bf.rotation.y = -a;
        var flap = Math.sin(elapsed * 14 + bd.phase) * 0.65;
        bd.leftWing.rotation.z = flap;
        bd.rightWing.rotation.z = -flap;
      }

      /* Twinkling stars */
      for (i = 0; i < skyStars.length; i++) {
        var st = skyStars[i];
        var sd = st.userData;
        var pulse = 0.72 + Math.sin(elapsed * 2.5 + sd.phase) * 0.28;
        st.scale.setScalar(sd.baseScale * pulse);
        st.material.opacity = sd.baseOpacity * (0.65 + 0.35 * pulse);
      }

      /* Animate boxes, lids, cats, mini rainbows */
      for (i = 0; i < spotEntries.length; i++) {
        var e = spotEntries[i];

        /* Hover highlight ring */
        var wantRing = (!lockedInput && i === hoveredIndex) ? 0.92 : 0;
        e.ring.material.opacity += (wantRing - e.ring.material.opacity) * Math.min(1, dt * 14);
        if (e.ring.material.opacity > 0.02) {
          e.ring.rotation.z = elapsed * 1.8;
        }

        if (!e.revealed) {
          /* Gentle lively mystery box bob & occasional playful wiggle */
          var hoverLift = (i === hoveredIndex && !lockedInput) ? 0.16 : 0;
          var bob = Math.sin(elapsed * 2.2 + e.wigglePhase) * 0.045 * motionScale;
          e.boxGroup.position.y += ((0.12 + bob + hoverLift) - e.boxGroup.position.y) * Math.min(1, dt * 12);

          var wantScale = (i === hoveredIndex && !lockedInput) ? 1.08 : 1.0;
          var s = e.boxGroup.scale.x + (wantScale - e.boxGroup.scale.x) * Math.min(1, dt * 12);
          e.boxGroup.scale.setScalar(s);

          /* Subtle periodic kitten wiggle */
          var wiggleWave = Math.sin(elapsed * 1.1 + e.wigglePhase * 2.3);
          var wiggleAmt = wiggleWave > 0.93 ? Math.sin(elapsed * 26) * 0.075 * motionScale : 0;
          e.boxGroup.rotation.z = wiggleAmt;
        } else {
          /* Opening spring animation */
          if (e.opening) {
            e.openAnim = Math.min(1, e.openAnim + dt * 3.1);
            var p = e.openAnim;
            /* Lid pops up and flips out */
            e.lidGroup.position.y = 0.94 + p * 2.1;
            e.lidGroup.rotation.x = -p * 2.4;
            e.lidGroup.rotation.z = p * 0.8;
            e.boxGroup.scale.setScalar(Math.max(0.01, 1 - Math.max(0, (p - 0.15) / 0.65)));

            /* Pop-out reveal with elastic overshoot, smiling forward at the player */
            if (e.revealMesh) {
              var elastic = p < 0.7 ? (p / 0.7) * 1.14 : 1.14 - ((p - 0.7) / 0.3) * 0.14;
              e.revealMesh.scale.setScalar(Math.max(0.05, elastic));
              e.revealMesh.position.y = Math.sin(p * Math.PI) * 0.65;
              if (e.kind === "cat") {
                e.revealMesh.rotation.y = Math.sin(p * Math.PI * 2) * 0.22;
              }
            }

            if (p >= 1) {
              e.opening = false;
              e.boxGroup.visible = false;
              if (e.revealMesh) {
                e.revealMesh.scale.setScalar(1);
                e.revealMesh.position.y = 0;
                e.revealMesh.rotation.y = 0;
              }
            }
          } else if (e.revealMesh) {
            /* Idle happy animations for revealed items */
            if (e.kind === "cat") {
              var cu = e.revealMesh.userData;
              var danceBoost = celebrateTimer > 0 ? 1 : 0;

              /* Tail wag */
              cu.tailGroup.rotation.y = Math.sin(elapsed * (danceBoost ? 10 : 4.2) + e.wigglePhase) * 0.42 * motionScale;

              /* Cute head bob & tilt */
              cu.headGroup.rotation.z = Math.sin(elapsed * 2.1 + e.wigglePhase) * 0.1 * motionScale;
              cu.headGroup.rotation.y = Math.sin(elapsed * 1.35 + e.wigglePhase) * 0.16 * motionScale;
              cu.crownStar.rotation.y = elapsed * 2.2;

              /* Periodic adorable blink */
              cu.blinkTimer -= dt;
              if (cu.blinkTimer <= 0) {
                cu.eyesGroup.scale.y = 0.12;
                if (cu.blinkTimer <= -0.11) {
                  cu.eyesGroup.scale.y = 1;
                  cu.blinkTimer = 2.4 + Math.random() * 2.8;
                }
              }

              /* Joyful hop on re-tap or win celebration */
              if (cu.hopTimer > 0) {
                cu.hopTimer = Math.max(0, cu.hopTimer - dt);
                var hp = 1 - cu.hopTimer / 0.65;
                cu.bodyGroup.position.y = 0.18 + Math.sin(hp * Math.PI) * 0.58;
                cu.bodyGroup.rotation.y = Math.sin(hp * Math.PI * 2) * 0.35;
              } else if (danceBoost) {
                var wave = Math.abs(Math.sin(elapsed * 6.5 + i * 0.7));
                cu.bodyGroup.position.y = 0.18 + wave * 0.42 * motionScale;
                cu.bodyGroup.rotation.y = Math.sin(elapsed * 4 + i) * 0.28 * motionScale;
              } else {
                cu.bodyGroup.position.y = 0.18 + Math.sin(elapsed * 2.6 + e.wigglePhase) * 0.03 * motionScale;
                cu.bodyGroup.rotation.y *= 0.88;
              }
            } else if (e.kind === "rainbow" && e.revealMesh.userData.archGroup) {
              e.revealMesh.userData.archGroup.rotation.y = elapsed * 1.15 * motionScale;
              e.revealMesh.userData.archGroup.position.y = 0.44 + Math.sin(elapsed * 2.8) * 0.08 * motionScale;
            }
          }
        }
      }

      /* Update 3D particles */
      for (i = particles.length - 1; i >= 0; i--) {
        var pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particleGroup.remove(pt.sprite);
          pt.sprite.material.dispose();
          particles.splice(i, 1);
          continue;
        }
        pt.vy -= 9.5 * dt;
        pt.sprite.position.x += pt.vx * dt;
        pt.sprite.position.y += pt.vy * dt;
        pt.sprite.position.z += pt.vz * dt;
        var ratio = 1 - pt.life / pt.maxLife;
        pt.sprite.material.opacity = ratio;
        var ps = pt.baseScale * (0.4 + 0.8 * ratio);
        pt.sprite.scale.set(ps, ps, 1);
      }

      /* Update floating "+5!" sprites */
      for (i = popSprites.length - 1; i >= 0; i--) {
        var pspr = popSprites[i];
        pspr.life += dt;
        if (pspr.life >= pspr.maxLife) {
          spriteGroup.remove(pspr.sprite);
          if (pspr.sprite.material.map) pspr.sprite.material.map.dispose();
          pspr.sprite.material.dispose();
          popSprites.splice(i, 1);
          continue;
        }
        var t = pspr.life / pspr.maxLife;
        pspr.sprite.position.y = pspr.startY + t * 1.35;
        pspr.sprite.material.opacity = t < 0.7 ? 1 : (1 - t) / 0.3;
      }

      renderer.render(scene, camera);
    }

    /* Resize observation */
    var resizeTimer = 0;
    function scheduleResize() {
      updateCameraFraming(false);
      root.clearTimeout(resizeTimer);
      resizeTimer = root.setTimeout(function () {
        updateCameraFraming(false);
      }, 160);
    }

    root.addEventListener("resize", scheduleResize);
    root.addEventListener("orientationchange", scheduleResize);
    if (root.visualViewport) {
      root.visualViewport.addEventListener("resize", scheduleResize);
    }
    if (typeof ResizeObserver === "function") {
      var ro = new ResizeObserver(scheduleResize);
      ro.observe(container);
    }

    /* Helper for automated verification & accessibility: project a 3D box center to viewport pixels */
    function getBoxScreenPoint(index) {
      var entry = spotEntries[index];
      if (!entry) return null;
      var rect = renderer.domElement.getBoundingClientRect();
      var worldPos = new THREE.Vector3();
      entry.root.getWorldPosition(worldPos);
      worldPos.y += 0.65;
      var proj = worldPos.project(camera);
      return {
        x: rect.left + (proj.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-proj.y * 0.5 + 0.5) * rect.height,
        inView: proj.x >= -0.98 && proj.x <= 0.98 && proj.y >= -0.98 && proj.y <= 0.98
      };
    }

    function getThemeInfo() {
      return { name: currentTheme.name, emoji: currentTheme.emoji };
    }

    animate();

    return {
      buildBoard: buildBoard,
      syncState: syncState,
      bounceSpot: bounceSpot,
      resetCamera: resetCamera,
      setPaused: setPaused,
      resize: function () { updateCameraFraming(true); },
      getBoxScreenPoint: getBoxScreenPoint,
      getThemeInfo: getThemeInfo,
      getBoxCount: function () { return spotEntries.length; }
    };
  }

  root.RainbowCats3D = {
    create: createRainbowCats3D,
    THEMES: THEMES
  };
})(typeof window !== "undefined" ? window : global);
