/* Super Cat Bros — Complete 8 Worlds × 4 Levels (32 distinct playable levels, 1-1 through 8-4).
   Exports physics constants, world palettes, and level builders for both browser and Node tests. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.CatBrosLevels = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var TILE = 40;
  var ROWS = 15;
  var GROUND_Y = 12;

  /* Shared physics constants so tests verify reachability against real gameplay math. */
  var PHYSICS = {
    tile: TILE,
    rows: ROWS,
    gravity: 1500,
    jumpVel: -700,
    bounceVel: -940,
    walkSpeed: 220,
    runSpeed: 315,
    maxFall: 860,
    smallW: 26,
    smallH: 30,
    bigW: 28,
    bigH: 48
  };

  /* 8 distinct worlds with rich kid-friendly palettes and personalities. */
  var WORLDS = [
    {
      id: 1,
      name: "Sunny Meadow",
      emoji: "🌻",
      badgeColor: "#2ec45a",
      bossName: "Grumpy Hound",
      bossKind: "hound",
      palettes: {
        overground: {
          skyTop: "#5ec8ff", skyBot: "#dcf7ff", cloud: "#ffffff",
          hillFar: "#8de08b", hillNear: "#4fc45e",
          groundTop: "#3bd14f", groundDirt: "#c9834b", groundShade: "#9b5e31",
          brick: "#d4733c", brickLine: "#7a3b1a", stone: "#a68567",
          pipe: "#2bb84c", pipeLight: "#6ef087", pipeDark: "#1a7a30",
          bridge: "#d48d46", ambient: "pollen", deco: "meadow"
        },
        underground: {
          skyTop: "#24193e", skyBot: "#3f2a69", cloud: "#5b418e",
          hillFar: "#352459", hillNear: "#4c327b",
          groundTop: "#56d0b4", groundDirt: "#4c4a82", groundShade: "#2f2c59",
          brick: "#6c59a8", brickLine: "#2d2152", stone: "#574a80",
          pipe: "#2ca89a", pipeLight: "#6ce6d4", pipeDark: "#1a6860",
          bridge: "#8a6cd9", ambient: "sparkle", deco: "yarn"
        },
        sky: {
          skyTop: "#49aef7", skyBot: "#e9f9ff", cloud: "#ffffff",
          hillFar: "#c7ecff", hillNear: "#7cd182",
          groundTop: "#40cc5c", groundDirt: "#9e6f47", groundShade: "#6f4929",
          brick: "#e09f56", brickLine: "#875221", stone: "#998777",
          pipe: "#33b874", pipeLight: "#79f0b0", pipeDark: "#1c7548",
          bridge: "#cf8c43", ambient: "leaf", deco: "trees"
        },
        castle: {
          skyTop: "#2c1e3d", skyBot: "#5c2e4f", cloud: "#7d466d",
          hillFar: "#3d2547", hillNear: "#523257",
          groundTop: "#9f94b0", groundDirt: "#655b75", groundShade: "#3f364d",
          brick: "#7d6e8f", brickLine: "#3b304a", stone: "#8a7f9c",
          pipe: "#5d8a9c", pipeLight: "#98c8db", pipeDark: "#355361",
          bridge: "#e88b43", hazardTop: "#ff6b35", hazardBot: "#ffb627",
          ambient: "ember", deco: "castle"
        }
      }
    },
    {
      id: 2,
      name: "Sandy Dunes",
      emoji: "🏜️",
      badgeColor: "#ff9a1f",
      bossName: "Sand Hound",
      bossKind: "hound",
      palettes: {
        overground: {
          skyTop: "#4aaeff", skyBot: "#ffeab8", cloud: "#fff8e8",
          hillFar: "#f7c774", hillNear: "#e5a64e",
          groundTop: "#ffd166", groundDirt: "#d8903c", groundShade: "#a66424",
          brick: "#cf7d3e", brickLine: "#7a3f15", stone: "#c29258",
          pipe: "#2eb0a0", pipeLight: "#72ebdb", pipeDark: "#1b7066",
          bridge: "#b87439", ambient: "sand", deco: "dunes"
        },
        underground: {
          skyTop: "#362018", skyBot: "#663c26", cloud: "#805036",
          hillFar: "#4d2c1e", hillNear: "#6b3e28",
          groundTop: "#e6b873", groundDirt: "#8c5634", groundShade: "#5c331b",
          brick: "#a86a3d", brickLine: "#542f16", stone: "#996943",
          pipe: "#c9953c", pipeLight: "#f5cd78", pipeDark: "#7d581b",
          bridge: "#c48d49", ambient: "sparkle", deco: "cave"
        },
        sky: {
          skyTop: "#ff9e5e", skyBot: "#fff0b5", cloud: "#fff9e6",
          hillFar: "#f7c272", hillNear: "#52b890",
          groundTop: "#6ed198", groundDirt: "#d49a55", groundShade: "#94642c",
          brick: "#d9924c", brickLine: "#7d491c", stone: "#b58b5e",
          pipe: "#2da6a2", pipeLight: "#78e6e2", pipeDark: "#186b68",
          bridge: "#c97d3b", ambient: "pollen", deco: "oasis"
        },
        castle: {
          skyTop: "#422120", skyBot: "#853d29", cloud: "#a6553c",
          hillFar: "#5c2b22", hillNear: "#783a2c",
          groundTop: "#d9a977", groundDirt: "#8f623d", groundShade: "#59381f",
          brick: "#ab784e", brickLine: "#54351c", stone: "#996b45",
          pipe: "#5b9e8d", pipeLight: "#96e0cc", pipeDark: "#316356",
          bridge: "#f29938", hazardTop: "#ff5c2e", hazardBot: "#ffd147",
          ambient: "ember", deco: "castle"
        }
      }
    },
    {
      id: 3,
      name: "Starry Night",
      emoji: "🌙",
      badgeColor: "#5a4cff",
      bossName: "Midnight Bot",
      bossKind: "vacuum",
      palettes: {
        overground: {
          skyTop: "#1a1f4d", skyBot: "#4c4996", cloud: "#807ed1",
          hillFar: "#2c316b", hillNear: "#3f428a",
          groundTop: "#6be3ff", groundDirt: "#3f427a", groundShade: "#24264f",
          brick: "#7b6ec7", brickLine: "#362c6e", stone: "#5e5c94",
          pipe: "#4ea8de", pipeLight: "#9ee2ff", pipeDark: "#24618a",
          bridge: "#b287f5", ambient: "star", deco: "night"
        },
        underground: {
          skyTop: "#141838", skyBot: "#2c2e63", cloud: "#515596",
          hillFar: "#20234d", hillNear: "#333673",
          groundTop: "#a390ff", groundDirt: "#3d396e", groundShade: "#211e42",
          brick: "#6662a6", brickLine: "#292652", stone: "#545085",
          pipe: "#6e79d6", pipeLight: "#b4bcff", pipeDark: "#394085",
          bridge: "#c99bff", ambient: "star", deco: "rooftop"
        },
        sky: {
          skyTop: "#1b1447", skyBot: "#6b3fa0", cloud: "#a68cd6",
          hillFar: "#38256e", hillNear: "#533996",
          groundTop: "#89d6ff", groundDirt: "#4e448a", groundShade: "#2d2557",
          brick: "#9875d9", brickLine: "#472c78", stone: "#6d5ca3",
          pipe: "#4ecdc4", pipeLight: "#9ef5ee", pipeDark: "#237871",
          bridge: "#ffbd59", ambient: "sparkle", deco: "night"
        },
        castle: {
          skyTop: "#140e30", skyBot: "#40215e", cloud: "#6b4391",
          hillFar: "#241745", hillNear: "#382266",
          groundTop: "#8d86b8", groundDirt: "#4a4370", groundShade: "#292442",
          brick: "#665c91", brickLine: "#2d264a", stone: "#746b9e",
          pipe: "#5872a8", pipeLight: "#9eb8f0", pipeDark: "#304166",
          bridge: "#ff8c66", hazardTop: "#ff477e", hazardBot: "#ffb3c6",
          ambient: "ember", deco: "castle"
        }
      }
    },
    {
      id: 4,
      name: "Mushroom Forest",
      emoji: "🍄",
      badgeColor: "#e64980",
      bossName: "Spore Hound",
      bossKind: "hound",
      palettes: {
        overground: {
          skyTop: "#6bd9c7", skyBot: "#e9ffe8", cloud: "#ffffff",
          hillFar: "#72c98d", hillNear: "#3ba86b",
          groundTop: "#57d165", groundDirt: "#a66c55", groundShade: "#734433",
          brick: "#e0677f", brickLine: "#7a293a", stone: "#a6897c",
          pipe: "#e05a77", pipeLight: "#ff9cb2", pipeDark: "#8a293e",
          bridge: "#d49a6a", ambient: "pollen", deco: "mushroom"
        },
        underground: {
          skyTop: "#291836", skyBot: "#4f2d61", cloud: "#75478c",
          hillFar: "#3b224a", hillNear: "#553369",
          groundTop: "#7bf0c9", groundDirt: "#593e66", groundShade: "#35213d",
          brick: "#9e5c9c", brickLine: "#472145", stone: "#704d7a",
          pipe: "#4cc9b0", pipeLight: "#9cf5e3", pipeDark: "#217060",
          bridge: "#f099b8", ambient: "sparkle", deco: "glow"
        },
        sky: {
          skyTop: "#7cd4ff", skyBot: "#ffebf5", cloud: "#ffffff",
          hillFar: "#f7a8c4", hillNear: "#7ed49c",
          groundTop: "#ff7aa2", groundDirt: "#d99d73", groundShade: "#9e6642",
          brick: "#d96b96", brickLine: "#732c48", stone: "#a68791",
          pipe: "#60c47f", pipeLight: "#a6f0bc", pipeDark: "#2e7845",
          bridge: "#f5b878", ambient: "leaf", deco: "mushroom"
        },
        castle: {
          skyTop: "#331730", skyBot: "#6e2c5c", cloud: "#964980",
          hillFar: "#472042", hillNear: "#612c58",
          groundTop: "#b88fb0", groundDirt: "#6b4764", groundShade: "#40263b",
          brick: "#8f5e84", brickLine: "#42233b", stone: "#85627f",
          pipe: "#669c84", pipeLight: "#a3dec3", pipeDark: "#335948",
          bridge: "#ff9266", hazardTop: "#c74dff", hazardBot: "#ffb8f7",
          ambient: "ember", deco: "castle"
        }
      }
    },
    {
      id: 5,
      name: "Snowy Whiskers",
      emoji: "❄️",
      badgeColor: "#2f8cff",
      bossName: "Blizzard Bot",
      bossKind: "vacuum",
      palettes: {
        overground: {
          skyTop: "#72b7f7", skyBot: "#eff9ff", cloud: "#ffffff",
          hillFar: "#c7e6ff", hillNear: "#92c8f5",
          groundTop: "#f5fbff", groundDirt: "#8aaad1", groundShade: "#597aa6",
          brick: "#6fa8dc", brickLine: "#325c87", stone: "#92b0cf",
          pipe: "#3b9ad9", pipeLight: "#96d7ff", pipeDark: "#1d5d8a",
          bridge: "#b8dfff", ambient: "snow", deco: "snow"
        },
        underground: {
          skyTop: "#132945", skyBot: "#27517d", cloud: "#4c7fb0",
          hillFar: "#1d3b5e", hillNear: "#2c5582",
          groundTop: "#9ef0ff", groundDirt: "#3b6594", groundShade: "#203b59",
          brick: "#548ec2", brickLine: "#224669", stone: "#4a78a3",
          pipe: "#45b8cc", pipeLight: "#9cf0ff", pipeDark: "#206c7a",
          bridge: "#99e2ff", ambient: "snow", deco: "ice"
        },
        sky: {
          skyTop: "#6ca6f0", skyBot: "#f2e8ff", cloud: "#ffffff",
          hillFar: "#d4e8ff", hillNear: "#b3d1f7",
          groundTop: "#ffffff", groundDirt: "#92aed9", groundShade: "#5d7bb0",
          brick: "#89a8e0", brickLine: "#3b568a", stone: "#9fb2d1",
          pipe: "#4b8dd6", pipeLight: "#a6d1ff", pipeDark: "#235287",
          bridge: "#d4ecff", ambient: "snow", deco: "snow"
        },
        castle: {
          skyTop: "#17253d", skyBot: "#365078", cloud: "#5b79a6",
          hillFar: "#223452", hillNear: "#2f476e",
          groundTop: "#c2dbf5", groundDirt: "#5d7799", groundShade: "#354963",
          brick: "#6b88ab", brickLine: "#2d415c", stone: "#7e99b8",
          pipe: "#4aa6b8", pipeLight: "#99ebf7", pipeDark: "#24616e",
          bridge: "#7ed0ff", hazardTop: "#4fc3ff", hazardBot: "#d4f7ff",
          ambient: "snow", deco: "castle"
        }
      }
    },
    {
      id: 6,
      name: "Sunset Canyon",
      emoji: "🌅",
      badgeColor: "#ff6b35",
      bossName: "Ember Hound",
      bossKind: "hound",
      palettes: {
        overground: {
          skyTop: "#ff725e", skyBot: "#ffd98f", cloud: "#fff0db",
          hillFar: "#f08f62", hillNear: "#cf6944",
          groundTop: "#ff9f59", groundDirt: "#b85835", groundShade: "#7d351d",
          brick: "#c75d3a", brickLine: "#662814", stone: "#a6593f",
          pipe: "#d97d36", pipeLight: "#ffc085", pipeDark: "#824212",
          bridge: "#e09f56", ambient: "leaf", deco: "canyon"
        },
        underground: {
          skyTop: "#381c1a", skyBot: "#6b3129", cloud: "#8c4a40",
          hillFar: "#4d2621", hillNear: "#6e342c",
          groundTop: "#ffaa70", groundDirt: "#804031", groundShade: "#4f2218",
          brick: "#9e4d3a", brickLine: "#4f1e13", stone: "#874a3a",
          pipe: "#c9853c", pipeLight: "#f5be82", pipeDark: "#7a4a18",
          bridge: "#e09058", ambient: "ember", deco: "cave"
        },
        sky: {
          skyTop: "#d95f85", skyBot: "#ffe099", cloud: "#fff2e0",
          hillFar: "#f09986", hillNear: "#c46b5c",
          groundTop: "#ffad6e", groundDirt: "#a85a40", groundShade: "#6e3522",
          brick: "#bf6249", brickLine: "#61291a", stone: "#9e6250",
          pipe: "#3ca69c", pipeLight: "#87e8de", pipeDark: "#1c635c",
          bridge: "#f2ba66", ambient: "leaf", deco: "canyon"
        },
        castle: {
          skyTop: "#3b151e", skyBot: "#852d26", cloud: "#b04a3e",
          hillFar: "#521d26", hillNear: "#70292d",
          groundTop: "#cf9374", groundDirt: "#7d4a3a", groundShade: "#4d291f",
          brick: "#9c5646", brickLine: "#4a2117", stone: "#945f50",
          pipe: "#80758c", pipeLight: "#bfb4cc", pipeDark: "#453e4f",
          bridge: "#ff9b42", hazardTop: "#ff4f1f", hazardBot: "#ffd940",
          ambient: "ember", deco: "castle"
        }
      }
    },
    {
      id: 7,
      name: "Rainbow Sky",
      emoji: "🌈",
      badgeColor: "#b14cff",
      bossName: "Storm Bot",
      bossKind: "vacuum",
      palettes: {
        overground: {
          skyTop: "#75b5ff", skyBot: "#ffe4f7", cloud: "#ffffff",
          hillFar: "#ffb3d9", hillNear: "#b5e6ff",
          groundTop: "#ff80cc", groundDirt: "#8f75e6", groundShade: "#5943a6",
          brick: "#a66bff", brickLine: "#4d248a", stone: "#8a83cf",
          pipe: "#4cd98d", pipeLight: "#a6ffd0", pipeDark: "#21804e",
          bridge: "#ffd65c", ambient: "sparkle", deco: "rainbow"
        },
        underground: {
          skyTop: "#2b1c57", skyBot: "#5d3b9e", cloud: "#8e6ad1",
          hillFar: "#3d2778", hillNear: "#53369e",
          groundTop: "#ff9ee3", groundDirt: "#594494", groundShade: "#33255c",
          brick: "#8c59d4", brickLine: "#3d1e6b", stone: "#6e5aa8",
          pipe: "#ff80b5", pipeLight: "#ffc2db", pipeDark: "#993660",
          bridge: "#9eeeff", ambient: "sparkle", deco: "rainbow"
        },
        sky: {
          skyTop: "#579bff", skyBot: "#fff0f8", cloud: "#ffffff",
          hillFar: "#c7f2ff", hillNear: "#ffd6ed",
          groundTop: "#6ef0b4", groundDirt: "#7d93e8", groundShade: "#4b5ca6",
          brick: "#ff87b2", brickLine: "#913254", stone: "#998acc",
          pipe: "#55b8ff", pipeLight: "#b8e3ff", pipeDark: "#226596",
          bridge: "#ffdb63", ambient: "sparkle", deco: "rainbow"
        },
        castle: {
          skyTop: "#2c1752", skyBot: "#6e2e8f", cloud: "#9e5ac2",
          hillFar: "#3f2170", hillNear: "#572e96",
          groundTop: "#d4b8ff", groundDirt: "#664d94", groundShade: "#3d2b5e",
          brick: "#8a5cb8", brickLine: "#3c1f59", stone: "#856ca3",
          pipe: "#5cb8e0", pipeLight: "#a6e6ff", pipeDark: "#2a6985",
          bridge: "#ffd166", hazardTop: "#ff4fc4", hazardBot: "#ffe070",
          ambient: "sparkle", deco: "castle"
        }
      }
    },
    {
      id: 8,
      name: "Grand Fortress",
      emoji: "👑",
      badgeColor: "#8a3ffc",
      bossName: "Vacuum King",
      bossKind: "king",
      palettes: {
        overground: {
          skyTop: "#3d2459", skyBot: "#9e4d7a", cloud: "#c4749c",
          hillFar: "#522f6e", hillNear: "#6e3e80",
          groundTop: "#d4c3e8", groundDirt: "#6b5a82", groundShade: "#403452",
          brick: "#8c72a6", brickLine: "#3c2a4d", stone: "#7d6b91",
          pipe: "#7f5ca6", pipeLight: "#c49ee8", pipeDark: "#462d61",
          bridge: "#f5b849", ambient: "ember", deco: "castle"
        },
        underground: {
          skyTop: "#211530", skyBot: "#4d2c66", cloud: "#70498f",
          hillFar: "#2f1e42", hillNear: "#442b5e",
          groundTop: "#f7c45e", groundDirt: "#594870", groundShade: "#332842",
          brick: "#7a6396", brickLine: "#332345", stone: "#665280",
          pipe: "#d99e3f", pipeLight: "#ffda8a", pipeDark: "#805818",
          bridge: "#ff9e59", ambient: "sparkle", deco: "castle"
        },
        sky: {
          skyTop: "#421f5e", skyBot: "#c46273", cloud: "#f09ea8",
          hillFar: "#692e78", hillNear: "#8c4287",
          groundTop: "#ffd670", groundDirt: "#7d5885", groundShade: "#4d3254",
          brick: "#9e6e94", brickLine: "#4a2a44", stone: "#876380",
          pipe: "#d47293", pipeLight: "#ffb5cf", pipeDark: "#7a314a",
          bridge: "#ffe066", ambient: "ember", deco: "castle"
        },
        castle: {
          skyTop: "#1f0f36", skyBot: "#661f47", cloud: "#963b69",
          hillFar: "#33174a", hillNear: "#4d2266",
          groundTop: "#ffe085", groundDirt: "#5e4c78", groundShade: "#362a47",
          brick: "#8a68a6", brickLine: "#362147", stone: "#7c6494",
          pipe: "#b88a32", pipeLight: "#ffe08a", pipeDark: "#6b4b12",
          bridge: "#ffd147", hazardTop: "#ff3b5c", hazardBot: "#ffd166",
          ambient: "ember", deco: "castle"
        }
      }
    }
  ];

  var CAT_FRIENDS = [
    { name: "Mittens", color: "#ff9a4a", accent: "#fff4e6" },
    { name: "Pebble", color: "#9eb3c2", accent: "#f0f7fa" },
    { name: "Buttercup", color: "#ffd166", accent: "#fff8e1" },
    { name: "Berry", color: "#ff7aa2", accent: "#ffeef4" },
    { name: "Cloudy", color: "#d6ecff", accent: "#ffffff" },
    { name: "Pepper", color: "#5e548e", accent: "#f2ebff" },
    { name: "Cinnamon", color: "#d98455", accent: "#ffefe3" },
    { name: "Daisy", color: "#f5c451", accent: "#ffffff" },
    { name: "Oasis", color: "#56cfe1", accent: "#e8fcff" },
    { name: "Dune", color: "#e6b873", accent: "#fff7e6" },
    { name: "Saffron", color: "#ff9248", accent: "#fff2e6" },
    { name: "Sparkle", color: "#a78bfa", accent: "#f5f3ff" },
    { name: "Luna", color: "#7289da", accent: "#eef2ff" },
    { name: "Comet", color: "#64dfdf", accent: "#e8ffff" },
    { name: "Twinkle", color: "#f9c74f", accent: "#fffbe6" },
    { name: "Starlight", color: "#c084fc", accent: "#faf5ff" },
    { name: "Truffle", color: "#b5838d", accent: "#fff0f3" },
    { name: "Fern", color: "#74c69d", accent: "#e9fcf2" },
    { name: "Sprout", color: "#95d5b2", accent: "#f2fff8" },
    { name: "Cap", color: "#f28482", accent: "#fff1f0" },
    { name: "Snowflake", color: "#eef6ff", accent: "#99ccff" },
    { name: "Cocoa", color: "#a47148", accent: "#f7ece1" },
    { name: "Frosty", color: "#80cfff", accent: "#ffffff" },
    { name: "Aurora", color: "#90f1ef", accent: "#f4e6ff" },
    { name: "Sunset", color: "#ff8c61", accent: "#fff2e6" },
    { name: "Peach", color: "#ffb4a2", accent: "#fff4f0" },
    { name: "Copper", color: "#e07a5f", accent: "#ffece6" },
    { name: "Amber", color: "#f2cc8f", accent: "#fff9ec" },
    { name: "Skittle", color: "#ff70a6", accent: "#fff0f6" },
    { name: "Prism", color: "#70d6ff", accent: "#f0fbff" },
    { name: "Sherbet", color: "#ffd670", accent: "#fff9e6" },
    { name: "Rainbow Cat Queen", color: "#ff66c4", accent: "#ffe66d", queen: true }
  ];

  var LEVEL_NAMES = [
    ["Meadow Walk", "Yarn Tunnel", "Treetop Bridges", "Grumpy Hound's Castle"],
    ["Sunny Pyramids", "Catnip Caves", "Oasis Bridges", "Sand Hound's Keep"],
    ["Moonlight Path", "Rooftop Hops", "Starlight Bridges", "Midnight Vacuum Keep"],
    ["Giant Toadstools", "Glowing Hollow", "Cloud Canopies", "Spore Hound's Castle"],
    ["Frosty Pines", "Crystal Cavern", "Icicle Skyway", "Blizzard Bot Fortress"],
    ["Golden Cliffs", "Echo Tunnels", "Moving Gondolas", "Ember Hound's Citadel"],
    ["Cotton Clouds", "Prism Tunnel", "Rainbow Bridges", "Storm Bot's Keep"],
    ["Outer Ramparts", "Clockwork Vault", "Skywalk Gauntlet", "Vacuum King's Fortress"]
  ];

  function mulberry32(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeGrid(width, height) {
    var rows = [];
    var r, c;
    for (r = 0; r < height; r++) {
      var row = [];
      for (c = 0; c < width; c++) row.push(".");
      rows.push(row);
    }
    return rows;
  }

  function setTile(grid, x, y, ch) {
    if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) {
      grid[y][x] = ch;
    }
  }

  function getTile(grid, x, y) {
    if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) return ".";
    return grid[y][x];
  }

  function fillGround(grid, x0, x1, topY) {
    var y0 = topY == null ? GROUND_Y : topY;
    var x, y;
    for (x = x0; x <= x1; x++) {
      setTile(grid, x, y0, "G");
      for (y = y0 + 1; y < ROWS; y++) {
        setTile(grid, x, y, "D");
      }
    }
  }

  function fillHazard(grid, x0, x1) {
    var x;
    for (x = x0; x <= x1; x++) {
      setTile(grid, x, 13, "H");
      setTile(grid, x, 14, "H");
    }
  }

  function placePipe(grid, x, topY, bottomY) {
    setTile(grid, x, topY, "L");
    setTile(grid, x + 1, topY, "R");
    for (var y = topY + 1; y <= bottomY; y++) {
      setTile(grid, x, y, "l");
      setTile(grid, x + 1, y, "r");
    }
  }

  function placeStairsUp(grid, startX, height, baseY) {
    var b = baseY == null ? GROUND_Y : baseY;
    for (var step = 0; step < height; step++) {
      for (var y = b - 1; y >= b - 1 - step; y--) {
        setTile(grid, startX + step, y, "X");
      }
    }
  }

  function placeStairsDown(grid, startX, height, baseY) {
    var b = baseY == null ? GROUND_Y : baseY;
    for (var step = 0; step < height; step++) {
      var h = height - 1 - step;
      for (var y = b - 1; y >= b - 1 - h; y--) {
        setTile(grid, startX + step, y, "X");
      }
    }
  }

  function placeBridge(grid, x0, x1, y) {
    for (var x = x0; x <= x1; x++) {
      setTile(grid, x, y, "=");
    }
  }

  function placeBouncy(grid, x0, x1, y) {
    for (var x = x0; x <= x1; x++) {
      setTile(grid, x, y, "~");
    }
  }

  function addTreatArc(treats, startX, peakY, count, spacing, drop) {
    var sp = spacing || 1;
    var dr = drop == null ? 1.5 : drop;
    var mid = (count - 1) / 2;
    for (var i = 0; i < count; i++) {
      var t = mid > 0 ? (i - mid) / mid : 0;
      treats.push({
        x: (startX + i * sp + 0.5) * TILE,
        y: (peakY + t * t * dr + 0.5) * TILE
      });
    }
  }

  function addTreatLine(treats, startX, y, count) {
    for (var i = 0; i < count; i++) {
      treats.push({
        x: (startX + i + 0.5) * TILE,
        y: (y + 0.5) * TILE
      });
    }
  }

  function addBonusRoom(entryPipeX, entryPipeY, exitPipeX, exitPipeY, roomSeed) {
    var rw = 20;
    var rg = makeGrid(rw, ROWS);
    fillGround(rg, 0, rw - 1, 12);
    for (var x = 0; x < rw; x++) {
      setTile(rg, x, 0, "X");
      setTile(rg, x, 1, "X");
    }
    for (var y = 0; y < 12; y++) {
      setTile(rg, 0, y, "X");
      setTile(rg, rw - 1, y, "X");
    }
    /* Raised brick treat shelf */
    for (var bx = 5; bx <= 13; bx++) {
      setTile(rg, bx, 8, "B");
    }
    placePipe(rg, 16, 10, 11);
    setTile(rg, 15, 11, "X");
    var rt = [];
    addTreatLine(rt, 5, 5, 9);
    addTreatLine(rt, 5, 6.5, 9);
    addTreatLine(rt, 6, 10, 7);
    if (roomSeed % 2 === 0) {
      setTile(rg, 9, 5, "1");
    } else {
      setTile(rg, 9, 5, "P");
    }
    return {
      entryPipeX: entryPipeX,
      entryPipeY: entryPipeY,
      exitX: (exitPipeX + 1) * TILE,
      exitY: (exitPipeY - 1.2) * TILE,
      width: rw,
      grid: rg,
      spawnX: 2.5 * TILE,
      spawnY: 3.5 * TILE,
      exitPipeX: 16,
      exitPipeY: 10,
      treats: rt,
      kittens: [{ x: 9.5 * TILE, y: 7.5 * TILE, id: "bonus", found: false }]
    };
  }

  function buildWorld1Level1() {
    /* Handcrafted classic Super Mario Bros 1-1 homage, completely cat-themed! */
    var W = 128;
    var g = makeGrid(W, ROWS);
    var treats = [];
    var enemies = [];
    var kittens = [];
    var moving = [];
    var checkpoints = [];

    fillGround(g, 0, 44);
    fillGround(g, 47, 62);
    fillGround(g, 65, 92);
    fillGround(g, 95, W - 1);

    /* Iconic opening cluster */
    setTile(g, 11, 8, "?");
    setTile(g, 15, 8, "B");
    setTile(g, 16, 8, "P");
    setTile(g, 17, 8, "B");
    setTile(g, 18, 8, "?");
    setTile(g, 19, 8, "B");
    setTile(g, 17, 4, "?");
    addTreatLine(treats, 15, 6.7, 5);
    enemies.push({ kind: "mouse", x: 16.5 * TILE, y: 11.2 * TILE });

    /* Three ascending emerald pipes */
    placePipe(g, 24, 10, 11);
    placePipe(g, 31, 9, 11);
    enemies.push({ kind: "mouse", x: 28 * TILE, y: 11.2 * TILE });
    placePipe(g, 38, 8, 11); /* BONUS PIPE into secret treat room! */
    addTreatArc(treats, 23, 7.2, 4, 1, 1.2);
    enemies.push({ kind: "turtle", x: 35 * TILE, y: 11.2 * TILE });
    kittens.push({ x: 38.9 * TILE, y: 5.5 * TILE, id: "k1", found: false });

    /* First friendly gap with treat arc */
    addTreatArc(treats, 44, 8, 4, 1, 1.4);

    /* Mid-section blocks + checkpoint bell */
    setTile(g, 50, 8, "B");
    setTile(g, 51, 8, "P");
    setTile(g, 52, 8, "B");
    setTile(g, 53, 4, "B");
    setTile(g, 54, 4, "B");
    setTile(g, 55, 4, "M");
    setTile(g, 56, 4, "B");
    setTile(g, 57, 4, "B");
    addTreatLine(treats, 53, 2.7, 5);
    enemies.push({ kind: "mouse", x: 52 * TILE, y: 11.2 * TILE });
    enemies.push({ kind: "mouse", x: 55 * TILE, y: 11.2 * TILE });
    checkpoints.push({ x: 60 * TILE, y: 11 * TILE });

    /* Second gap + bouncy helper cloud + star block */
    addTreatArc(treats, 62, 7.8, 4, 1, 1.3);
    setTile(g, 68, 8, "B");
    setTile(g, 69, 8, "S");
    setTile(g, 70, 8, "B");
    enemies.push({ kind: "roomba", x: 72 * TILE, y: 11.2 * TILE });
    setTile(g, 74, 8, "?");
    setTile(g, 77, 8, "?");
    setTile(g, 77, 4, "1");
    setTile(g, 80, 8, "?");
    addTreatLine(treats, 74, 6.6, 7);
    kittens.push({ x: 77.5 * TILE, y: 2.5 * TILE, id: "k2", found: false });

    /* Staircase pyramid */
    placeStairsUp(g, 84, 4);
    placeStairsDown(g, 89, 4);
    enemies.push({ kind: "turtle", x: 86 * TILE, y: 7.2 * TILE });

    /* Pipe with peeking Yarn Plant */
    placePipe(g, 97, 9, 11);
    enemies.push({ kind: "plant", x: 98 * TILE, y: 9 * TILE, pipeTopY: 9 * TILE });
    setTile(g, 102, 8, "B");
    setTile(g, 103, 8, "?");
    setTile(g, 104, 8, "B");
    enemies.push({ kind: "mouse", x: 103 * TILE, y: 11.2 * TILE });

    /* Final staircase to the Cat Tower Flagpole */
    placeStairsUp(g, 107, 6);
    setTile(g, 112, 6, "X");
    var flagX = 117;
    setTile(g, flagX, 11, "X");
    setTile(g, flagX, 10, "C");
    kittens.push({ x: 113.5 * TILE, y: 4.5 * TILE, id: "k3", found: false });

    return {
      index: 0,
      world: 1,
      stage: 1,
      code: "1-1",
      name: "Meadow Walk",
      theme: "overground",
      palette: WORLDS[0].palettes.overground,
      width: W,
      height: ROWS,
      grid: g,
      spawnX: 2.5 * TILE,
      spawnY: 10.5 * TILE,
      flagX: flagX,
      flagTopY: 3,
      flagBottomY: 10,
      castleX: 122,
      treats: treats,
      enemies: enemies,
      kittens: kittens,
      movingPlatforms: moving,
      checkpoints: checkpoints,
      boss: null,
      bonusRoom: addBonusRoom(38, 8, 97, 9, 1),
      rescueCat: CAT_FRIENDS[0]
    };
  }

  function buildStandardLevel(worldIdx, stageIdx) {
    var world = WORLDS[worldIdx];
    var levelIndex = worldIdx * 4 + stageIdx;
    var code = (worldIdx + 1) + "-" + (stageIdx + 1);
    var rand = mulberry32((worldIdx + 1) * 1009 + (stageIdx + 1) * 313 + 77);
    var theme = stageIdx === 0 ? "overground" : stageIdx === 1 ? "underground" : stageIdx === 2 ? "sky" : "castle";
    var palette = world.palettes[theme];
    var isBoss = stageIdx === 3;
    var difficulty = worldIdx + stageIdx * 0.45; // 0 .. ~8.35

    if (isBoss) {
      return buildCastleBossLevel(worldIdx, stageIdx, rand);
    }

    var W = 112 + worldIdx * 4 + stageIdx * 6;
    var g = makeGrid(W, ROWS);
    var treats = [];
    var enemies = [];
    var kittens = [];
    var moving = [];
    var checkpoints = [];
    var bonusRoom = null;

    var enemyPool = worldIdx === 0
      ? ["mouse", "turtle", "roomba"]
      : worldIdx === 1
        ? ["mouse", "roomba", "turtle", "spider"]
        : ["mouse", "roomba", "turtle", "spider"];

    function pickEnemy() {
      return enemyPool[Math.floor(rand() * enemyPool.length)];
    }

    /* Starting safe landing zone */
    fillGround(g, 0, 14, theme === "sky" ? 11 : GROUND_Y);

    /* Underground ceiling gives cozy classic SMB cave atmosphere */
    if (theme === "underground") {
      for (var cx = 0; cx < W - 18; cx++) {
        setTile(g, cx, 0, "X");
        setTile(g, cx, 1, "B");
      }
      /* Secret upper walkway opening near the start */
      for (var ux = 6; ux < 11; ux++) setTile(g, ux, 1, ".");
      setTile(g, 8, 8, "P");
    } else {
      setTile(g, 8, 8, "?");
      setTile(g, 9, 8, "P");
      setTile(g, 10, 8, "?");
    }

    addTreatLine(treats, 5, 10, 4);

    var x = 15;
    var goalStart = W - 18;
    var cpPlaced = false;
    var segCount = 0;
    var kittenPositions = [];
    var bonusPlaced = false;

    while (x < goalStart - 10) {
      segCount++;
      /* Place checkpoint bell around the middle */
      if (!cpPlaced && x > goalStart * 0.46) {
        fillGround(g, x, x + 7, GROUND_Y);
        checkpoints.push({ x: (x + 3.5) * TILE, y: (GROUND_Y - 1) * TILE });
        setTile(g, x + 5, 8, "P");
        x += 8;
        cpPlaced = true;
        continue;
      }

      var roll = rand();

      if (theme === "sky") {
        if (roll < 0.28) {
          /* Bouncy cloud / mushroom trampoline hop! */
          var bLen = 4;
          fillGround(g, x, x + 2, 11);
          placeBouncy(g, x + 4, x + 4 + bLen - 1, 10);
          placeBridge(g, x + 10, x + 14, 7);
          addTreatArc(treats, x + 4, 4.5, 6, 1.1, 2.2);
          kittenPositions.push({ x: (x + 12) * TILE, y: 5.5 * TILE });
          x += 16;
        } else if (roll < 0.56) {
          /* Moving platform sky crossing */
          var gapStart = x;
          var gapEnd = x + 10;
          fillGround(g, x, x + 1, 10);
          moving.push({
            x: (gapStart + 3) * TILE,
            y: 9.5 * TILE,
            w: 3 * TILE,
            h: 16,
            axis: rand() < 0.55 ? "x" : "y",
            range: rand() < 0.55 ? 2.4 * TILE : 2.1 * TILE,
            speed: 1.05 + Math.min(0.65, difficulty * 0.06),
            phase: rand() * Math.PI * 2
          });
          addTreatLine(treats, gapStart + 3, 6.8, 5);
          fillGround(g, gapEnd, gapEnd + 3, 9);
          setTile(g, gapEnd + 1, 5, rand() < 0.4 ? "S" : "?");
          x = gapEnd + 5;
        } else if (roll < 0.80) {
          /* Elevated treetop / rainbow bridge run */
          var len = 9 + Math.floor(rand() * 3);
          var by = 8 + (rand() < 0.5 ? 1 : 0);
          placeBridge(g, x, x + len, by);
          placeBridge(g, x + 2, x + len - 2, by - 3);
          addTreatLine(treats, x + 2, by - 4.2, len - 3);
          enemies.push({ kind: pickEnemy(), x: (x + 4) * TILE, y: (by - 0.8) * TILE });
          if (rand() < 0.55) {
            enemies.push({ kind: "spider", x: (x + len - 2) * TILE, y: (by - 0.8) * TILE });
          }
          x += len + 2;
        } else {
          /* Stepping stone clouds (always max 2-tile gap) */
          for (var s = 0; s < 3; s++) {
            var sy = 10 - (s % 2);
            placeBridge(g, x, x + 2, sy);
            addTreatLine(treats, x, sy - 1.5, 3);
            x += 5;
          }
          fillGround(g, x, x + 2, 10);
          x += 4;
        }
      } else if (theme === "underground") {
        if (roll < 0.25) {
          /* Pipe & plant corridor */
          fillGround(g, x, x + 11, GROUND_Y);
          placePipe(g, x + 2, 9, 11);
          if (!bonusPlaced && stageIdx === 1) {
            bonusRoom = addBonusRoom(x + 2, 9, x + 8, 9, worldIdx + 2);
            bonusPlaced = true;
          } else {
            enemies.push({ kind: "plant", x: (x + 3) * TILE, y: 9 * TILE, pipeTopY: 9 * TILE });
          }
          placePipe(g, x + 7, 10, 11);
          if (difficulty >= 1.5) {
            enemies.push({ kind: "plant", x: (x + 8) * TILE, y: 10 * TILE, pipeTopY: 10 * TILE });
          }
          addTreatArc(treats, x + 3, 6.2, 5, 1, 1.4);
          x += 12;
        } else if (roll < 0.52) {
          /* Brick treat gallery with multi-treat block & hidden 1-Up */
          fillGround(g, x, x + 11, GROUND_Y);
          for (var bx = 2; bx <= 9; bx++) {
            setTile(g, x + bx, 8, bx === 5 ? "M" : bx === 3 ? "?" : "B");
          }
          if (rand() < 0.5) setTile(g, x + 6, 4, "1");
          addTreatLine(treats, x + 2, 6.5, 8);
          enemies.push({ kind: pickEnemy(), x: (x + 4) * TILE, y: 11.2 * TILE });
          enemies.push({ kind: pickEnemy(), x: (x + 8) * TILE, y: 11.2 * TILE });
          kittenPositions.push({ x: (x + 5.5) * TILE, y: 5.5 * TILE });
          x += 12;
        } else if (roll < 0.76) {
          /* Underground moving lift over safe shallow gap */
          fillGround(g, x, x + 2, GROUND_Y);
          moving.push({
            x: (x + 4.5) * TILE,
            y: 10 * TILE,
            w: 3 * TILE,
            h: 16,
            axis: "x",
            range: 1.8 * TILE,
            speed: 1.1 + Math.min(0.5, difficulty * 0.05),
            phase: rand() * Math.PI * 2
          });
          addTreatArc(treats, x + 3, 7.5, 5, 1, 1.3);
          fillGround(g, x + 9, x + 12, GROUND_Y);
          x += 13;
        } else {
          /* Staircase + brick ceiling treasure hop */
          fillGround(g, x, x + 12, GROUND_Y);
          placeStairsUp(g, x + 1, 3);
          setTile(g, x + 5, 7, "?");
          setTile(g, x + 6, 7, rand() < 0.4 ? "S" : "P");
          setTile(g, x + 7, 7, "?");
          placeStairsDown(g, x + 9, 3);
          enemies.push({ kind: "turtle", x: (x + 6) * TILE, y: 11.2 * TILE });
          x += 13;
        }
      } else {
        /* Overground rich SMB-style segments */
        if (roll < 0.24) {
          /* Pipe duo with optional Bonus Pipe */
          fillGround(g, x, x + 11, GROUND_Y);
          placePipe(g, x + 2, 10, 11);
          placePipe(g, x + 7, 8, 11);
          if (!bonusPlaced && worldIdx >= 1) {
            bonusRoom = addBonusRoom(x + 7, 8, x + 10, 10, worldIdx + 1);
            bonusPlaced = true;
          } else if (difficulty >= 0.8) {
            enemies.push({ kind: "plant", x: (x + 8) * TILE, y: 8 * TILE, pipeTopY: 8 * TILE });
          }
          enemies.push({ kind: pickEnemy(), x: (x + 5) * TILE, y: 11.2 * TILE });
          addTreatArc(treats, x + 3, 6.2, 5, 1, 1.4);
          x += 12;
        } else if (roll < 0.48) {
          /* Classic block row + upper bonus tier */
          fillGround(g, x, x + 11, GROUND_Y);
          setTile(g, x + 2, 8, "B");
          setTile(g, x + 3, 8, "?");
          setTile(g, x + 4, 8, segCount % 3 === 0 ? "P" : "B");
          setTile(g, x + 5, 8, "?");
          setTile(g, x + 6, 8, "B");
          setTile(g, x + 4, 4, rand() < 0.35 ? "1" : "S");
          addTreatLine(treats, x + 2, 6.6, 5);
          enemies.push({ kind: pickEnemy(), x: (x + 5) * TILE, y: 11.2 * TILE });
          if (difficulty >= 2) {
            enemies.push({ kind: pickEnemy(), x: (x + 9) * TILE, y: 11.2 * TILE });
          }
          kittenPositions.push({ x: (x + 4.5) * TILE, y: 2.5 * TILE });
          x += 12;
        } else if (roll < 0.70) {
          /* Friendly gap (strictly 2 or 3 tiles wide!) with treat arc */
          var gw = difficulty >= 3.5 && rand() < 0.5 ? 3 : 2;
          fillGround(g, x, x + 2, GROUND_Y);
          addTreatArc(treats, x + 2.5, 7.6, gw + 2, 0.95, 1.4);
          fillGround(g, x + 3 + gw, x + 8 + gw, GROUND_Y);
          enemies.push({ kind: pickEnemy(), x: (x + 5 + gw) * TILE, y: 11.2 * TILE });
          x += 9 + gw;
        } else if (roll < 0.86) {
          /* Bouncy mushroom/cloud detour to high treat trail! */
          fillGround(g, x, x + 11, GROUND_Y);
          placeBouncy(g, x + 2, x + 3, 11);
          placeBridge(g, x + 5, x + 9, 6);
          addTreatLine(treats, x + 5, 4.7, 5);
          setTile(g, x + 7, 3, "M");
          kittenPositions.push({ x: (x + 7.5) * TILE, y: 4.5 * TILE });
          enemies.push({ kind: pickEnemy(), x: (x + 8) * TILE, y: 11.2 * TILE });
          x += 12;
        } else {
          /* Pyramid staircase + turtle shell bowling fun */
          fillGround(g, x, x + 12, GROUND_Y);
          placeStairsUp(g, x + 1, 3);
          placeStairsDown(g, x + 6, 3);
          addTreatArc(treats, x + 2, 6.2, 5, 1.1, 1.2);
          enemies.push({ kind: "turtle", x: (x + 10) * TILE, y: 11.2 * TILE });
          x += 13;
        }
      }
    }

    /* Guarantee 3 adorable kittens scattered across the level! */
    if (kittenPositions.length < 3) {
      kittenPositions = [
        { x: Math.round(W * 0.25) * TILE, y: 6.5 * TILE },
        { x: Math.round(W * 0.54) * TILE, y: 6.5 * TILE },
        { x: Math.round(W * 0.78) * TILE, y: 5.5 * TILE }
      ];
    }
    for (var ki = 0; ki < 3; ki++) {
      var kp = kittenPositions[Math.floor(ki * kittenPositions.length / 3)];
      var kcol = Math.max(8, Math.min(goalStart - 4, Math.floor(kp.x / TILE)));
      var krow = Math.max(2, Math.min(10, Math.floor(kp.y / TILE)));
      /* Ensure kitten isn't stuck inside a solid block */
      while (krow > 2 && "BD?PS1MXLRlr".indexOf(getTile(g, kcol, krow)) !== -1) {
        krow--;
      }
      kittens.push({
        x: (kcol + 0.5) * TILE,
        y: (krow + 0.5) * TILE,
        id: "k" + (ki + 1),
        found: false
      });
    }

    /* Goal stretch: stairs + Cat Tower Flagpole + Cozy Cat House */
    fillGround(g, x, W - 1, GROUND_Y);
    if (enemies.length < 2) {
      enemies.push({ kind: pickEnemy(), x: (W - 19) * TILE, y: (GROUND_Y - 0.8) * TILE });
      if (enemies.length < 2) {
        enemies.push({ kind: pickEnemy(), x: 10 * TILE, y: ((theme === "sky" ? 11 : GROUND_Y) - 0.8) * TILE });
      }
    }
    if (theme === "underground") {
      for (var ux2 = goalStart + 2; ux2 < W; ux2++) {
        setTile(g, ux2, 0, ".");
        setTile(g, ux2, 1, ".");
      }
    }
    var stairBase = W - 15;
    placeStairsUp(g, stairBase, 5);
    var flagX = W - 8;
    setTile(g, flagX, 11, "X");
    setTile(g, flagX, 10, "C");

    return {
      index: levelIndex,
      world: worldIdx + 1,
      stage: stageIdx + 1,
      code: code,
      name: LEVEL_NAMES[worldIdx][stageIdx],
      theme: theme,
      palette: palette,
      width: W,
      height: ROWS,
      grid: g,
      spawnX: 2.5 * TILE,
      spawnY: (theme === "sky" ? 9.5 : 10.5) * TILE,
      flagX: flagX,
      flagTopY: 3,
      flagBottomY: 10,
      castleX: W - 4,
      treats: treats,
      enemies: enemies,
      kittens: kittens,
      movingPlatforms: moving,
      checkpoints: checkpoints,
      boss: null,
      bonusRoom: bonusRoom,
      rescueCat: CAT_FRIENDS[levelIndex]
    };
  }

  function buildCastleBossLevel(worldIdx, stageIdx, rand) {
    var world = WORLDS[worldIdx];
    var levelIndex = worldIdx * 4 + stageIdx;
    var code = (worldIdx + 1) + "-4";
    var W = 98 + worldIdx * 5;
    var g = makeGrid(W, ROWS);
    var treats = [];
    var enemies = [];
    var kittens = [];
    var moving = [];
    var checkpoints = [];

    /* Castle stone ceiling */
    for (var cx = 0; cx < W; cx++) {
      setTile(g, cx, 0, "X");
      setTile(g, cx, 1, "X");
    }

    /* Entrance corridor */
    fillGround(g, 0, 12, GROUND_Y);
    for (var y0 = 2; y0 < 12; y0++) setTile(g, 0, y0, "X");
    setTile(g, 7, 8, "P");
    setTile(g, 8, 8, "?");
    setTile(g, 9, 8, "?");
    addTreatLine(treats, 5, 10, 4);

    var x = 13;
    var arenaStart = W - 26;
    var cpPlaced = false;

    while (x < arenaStart - 8) {
      if (!cpPlaced && x > arenaStart * 0.45) {
        fillGround(g, x, x + 7, GROUND_Y);
        checkpoints.push({ x: (x + 3.5) * TILE, y: (GROUND_Y - 1) * TILE });
        setTile(g, x + 5, 8, "P");
        x += 8;
        cpPlaced = true;
        continue;
      }

      var r = rand();
      if (r < 0.34) {
        /* Bridge over glowing hazard moat! */
        var moat = 5 + (rand() < 0.4 ? 1 : 0);
        fillHazard(g, x, x + moat - 1);
        placeBridge(g, x, x + moat - 1, 10);
        addTreatArc(treats, x, 7.2, moat, 1, 1.4);
        fillGround(g, x + moat, x + moat + 5, GROUND_Y);
        enemies.push({ kind: rand() < 0.5 ? "roomba" : "mouse", x: (x + moat + 2.5) * TILE, y: 11.2 * TILE });
        x += moat + 6;
      } else if (r < 0.68) {
        /* Moving stone lift over moat */
        var gap = 7;
        fillHazard(g, x, x + gap - 1);
        moving.push({
          x: (x + 2) * TILE,
          y: 10.5 * TILE,
          w: 3 * TILE,
          h: 16,
          axis: "x",
          range: 1.8 * TILE,
          speed: 1.05 + worldIdx * 0.08,
          phase: rand() * Math.PI * 2
        });
        addTreatLine(treats, x + 1, 7.2, 5);
        fillGround(g, x + gap, x + gap + 4, GROUND_Y);
        x += gap + 5;
      } else {
        /* Fortress brick hallway with power-up + treats */
        fillGround(g, x, x + 9, GROUND_Y);
        setTile(g, x + 3, 8, "B");
        setTile(g, x + 4, 8, rand() < 0.35 ? "S" : "M");
        setTile(g, x + 5, 8, "B");
        addTreatLine(treats, x + 2, 6.2, 6);
        enemies.push({ kind: rand() < 0.5 ? "turtle" : "spider", x: (x + 6) * TILE, y: 11.2 * TILE });
        x += 10;
      }
    }

    /* Lead-in ledge to the Grand Boss Arena */
    fillGround(g, x, arenaStart, 11);
    setTile(g, arenaStart - 2, 7, "P");
    kittens.push({ x: Math.round(arenaStart * 0.32) * TILE, y: 8 * TILE, id: "k1", found: false });
    kittens.push({ x: Math.round(arenaStart * 0.66) * TILE, y: 7.5 * TILE, id: "k2", found: false });

    /* Collapsible boss bridge over glowing castle moat */
    var bridgeStart = arenaStart + 1;
    var bridgeEnd = arenaStart + 13;
    fillHazard(g, bridgeStart, bridgeEnd);
    placeBridge(g, bridgeStart, bridgeEnd, 10);

    /* Right side chamber holding the AXE / Drop Button and trapped Cat Friend! */
    var axeX = bridgeEnd + 1;
    var axeY = 9;
    fillGround(g, bridgeEnd + 1, W - 1, 10);
    setTile(g, axeX, axeY, "A");
    for (var yw = 2; yw < 10; yw++) setTile(g, W - 1, yw, "X");

    var cageX = W - 5;
    setTile(g, cageX, 9, "Q");
    kittens.push({ x: (bridgeStart + 6) * TILE, y: 6.2 * TILE, id: "k3", found: false });

    return {
      index: levelIndex,
      world: worldIdx + 1,
      stage: stageIdx + 1,
      code: code,
      name: LEVEL_NAMES[worldIdx][stageIdx],
      theme: "castle",
      palette: world.palettes.castle,
      width: W,
      height: ROWS,
      grid: g,
      spawnX: 2.5 * TILE,
      spawnY: 10.5 * TILE,
      flagX: null,
      castleX: null,
      treats: treats,
      enemies: enemies,
      kittens: kittens,
      movingPlatforms: moving,
      checkpoints: checkpoints,
      boss: {
        kind: world.bossKind,
        name: world.bossName,
        x: (bridgeStart + 8.5) * TILE,
        y: 8.2 * TILE,
        minX: (bridgeStart + 1.5) * TILE,
        maxX: (bridgeEnd - 1.5) * TILE,
        w: world.bossKind === "king" ? 56 : 48,
        h: world.bossKind === "king" ? 58 : 48,
        hp: 3 + Math.floor(worldIdx / 2),
        maxHp: 3 + Math.floor(worldIdx / 2),
        vx: -70 - worldIdx * 8,
        vy: 0,
        alive: true,
        falling: false,
        throwTimer: 1.8,
        jumpTimer: 1.5,
        hitFlash: 0
      },
      axe: { x: axeX, y: axeY, pressed: false },
      bridge: { startX: bridgeStart, endX: bridgeEnd, y: 10 },
      rescueCat: CAT_FRIENDS[levelIndex],
      rescueX: (cageX + 0.5) * TILE,
      rescueY: 9.2 * TILE,
      bonusRoom: null
    };
  }

  function buildAllLevels() {
    var list = [];
    for (var w = 0; w < 8; w++) {
      for (var s = 0; s < 4; s++) {
        if (w === 0 && s === 0) {
          list.push(buildWorld1Level1());
        } else {
          list.push(buildStandardLevel(w, s));
        }
      }
    }
    return list;
  }

  var LEVELS = null;

  function getLevels() {
    if (!LEVELS) LEVELS = buildAllLevels();
    return LEVELS;
  }

  function getLevel(index) {
    var all = getLevels();
    var idx = Math.max(0, Math.min(all.length - 1, Math.round(Number(index) || 0)));
    return all[idx];
  }

  function getLevelByCode(code) {
    var all = getLevels();
    for (var i = 0; i < all.length; i++) {
      if (all[i].code === code) return all[i];
    }
    return all[0];
  }

  function cloneGrid(grid) {
    return grid.map(function (row) { return row.slice(); });
  }

  return {
    TILE: TILE,
    ROWS: ROWS,
    GROUND_Y: GROUND_Y,
    PHYSICS: PHYSICS,
    WORLDS: WORLDS,
    CAT_FRIENDS: CAT_FRIENDS,
    LEVEL_COUNT: 32,
    getLevels: getLevels,
    getLevel: getLevel,
    getLevelByCode: getLevelByCode,
    cloneGrid: cloneGrid
  };
});
