/* Super Cat Bros — Pure game simulation & progress store.
   Runs identically in browser and Node.js tests. */
(function (root, factory) {
  var levelsApi = typeof module === "object" && module.exports
    ? require("./levels.js")
    : root.CatBrosLevels;
  var api = factory(levelsApi);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.CatBrosEngine = api;
})(typeof window !== "undefined" ? window : globalThis, function (Levels) {
  "use strict";

  var SAVE_KEY = "miriam-cat-bros-save";
  var TILE = Levels.TILE;
  var ROWS = Levels.ROWS;
  var P = Levels.PHYSICS;

  var SOLID_TILES = "GDB?PS1MX=LRlrU";

  function isSolidChar(ch) {
    return ch && ch !== "." && ch !== "H" && ch !== "C" && ch !== "A" && ch !== "Q" && ch !== "~" && SOLID_TILES.indexOf(ch) !== -1;
  }

  function isBouncyChar(ch) {
    return ch === "~";
  }

  function isOneWayChar(ch) {
    return ch === "=";
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function aabbOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ---------- Save Store ---------- */
  function defaultSave() {
    return {
      unlocked: 0,
      unlockAll: false,
      kidMode: false,
      completed: {},
      totalTreats: 0,
      totalScore: 0,
      catsRescued: 0,
      lastLevel: 0
    };
  }

  function loadSave(storage) {
    var st = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!st) return defaultSave();
    try {
      var raw = JSON.parse(st.getItem(SAVE_KEY) || "null");
      if (!raw || typeof raw !== "object") return defaultSave();
      var save = defaultSave();
      save.unlocked = clamp(Math.round(Number(raw.unlocked) || 0), 0, Levels.LEVEL_COUNT - 1);
      save.unlockAll = !!raw.unlockAll;
      save.kidMode = !!raw.kidMode;
      save.completed = raw.completed && typeof raw.completed === "object" ? raw.completed : {};
      save.totalTreats = Math.max(0, Math.round(Number(raw.totalTreats) || 0));
      save.totalScore = Math.max(0, Math.round(Number(raw.totalScore) || 0));
      save.lastLevel = clamp(Math.round(Number(raw.lastLevel) || 0), 0, Levels.LEVEL_COUNT - 1);
      save.catsRescued = countRescued(save);
      return save;
    } catch (err) {
      return defaultSave();
    }
  }

  function countRescued(save) {
    var done = save && save.completed ? save.completed : {};
    var n = 0;
    Object.keys(done).forEach(function (code) {
      if (done[code] && done[code].rescued) n++;
    });
    return n;
  }

  function writeSave(save, storage) {
    var st = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!st) return save;
    try {
      save.catsRescued = countRescued(save);
      st.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (err) {
      /* Private mode can block storage. */
    }
    return save;
  }

  function recordLevelClear(save, result, storage) {
    var code = result.code;
    var prev = save.completed[code] || { bestScore: 0, treats: 0, kittens: 0, rescued: false, clears: 0 };
    var next = {
      bestScore: Math.max(prev.bestScore || 0, Math.round(result.score || 0)),
      treats: Math.max(prev.treats || 0, Math.round(result.treats || 0)),
      kittens: Math.max(prev.kittens || 0, Math.round(result.kittens || 0)),
      rescued: true,
      clears: (prev.clears || 0) + 1
    };
    save.completed[code] = next;
    save.totalTreats = (save.totalTreats || 0) + Math.max(0, Math.round(result.treats || 0));
    save.totalScore = (save.totalScore || 0) + Math.max(0, Math.round(result.score || 0));
    if (result.index + 1 < Levels.LEVEL_COUNT) {
      save.unlocked = Math.max(save.unlocked || 0, result.index + 1);
      save.lastLevel = result.index + 1;
    } else {
      save.lastLevel = result.index;
    }
    save.catsRescued = countRescued(save);
    return writeSave(save, storage);
  }

  /* ---------- State Creation ---------- */
  function cloneEntities(level) {
    return {
      treats: level.treats.map(function (t, i) {
        return { id: i, x: t.x, y: t.y, collected: false, phase: i * 0.45 };
      }),
      kittens: level.kittens.map(function (k) {
        return { id: k.id, x: k.x, y: k.y, found: false, phase: Math.random() * Math.PI * 2 };
      }),
      enemies: level.enemies.map(function (e, i) {
        var isPlant = e.kind === "plant";
        return {
          id: i,
          kind: e.kind,
          x: e.x,
          y: e.y,
          w: e.kind === "turtle" ? 30 : isPlant ? 28 : 30,
          h: e.kind === "turtle" ? 32 : isPlant ? 36 : 26,
          vx: isPlant ? 0 : (e.kind === "roomba" ? -82 : e.kind === "spider" ? -64 : -58),
          vy: 0,
          alive: true,
          squished: 0,
          shell: false,
          shellMoving: false,
          facing: -1,
          pipeTopY: e.pipeTopY || e.y,
          plantOffset: 0,
          plantDir: 1,
          plantTimer: 1.0 + (i % 3) * 0.4,
          hopTimer: 1.1 + (i % 2) * 0.5
        };
      }),
      movingPlatforms: level.movingPlatforms.map(function (mp) {
        return {
          baseX: mp.x,
          baseY: mp.y,
          x: mp.x,
          y: mp.y,
          dx: 0,
          dy: 0,
          w: mp.w,
          h: mp.h,
          axis: mp.axis,
          range: mp.range,
          speed: mp.speed,
          phase: mp.phase || 0
        };
      }),
      checkpoints: level.checkpoints.map(function (cp) {
        return { x: cp.x, y: cp.y, active: false };
      }),
      boss: level.boss ? Object.assign({}, level.boss) : null,
      axe: level.axe ? Object.assign({}, level.axe) : null,
      bridge: level.bridge ? Object.assign({}, level.bridge) : null,
      rescueX: level.rescueX || null,
      rescueY: level.rescueY || null
    };
  }

  function startingLives(kidMode) {
    return kidMode ? 5 : 3;
  }

  function startingPower(kidMode) {
    return kidMode ? "big" : "small";
  }

  function captureRun(state) {
    return {
      lives: state && state.lives != null ? state.lives : startingLives(state && state.kidMode),
      score: state && state.score ? state.score : 0,
      power: state && state.player && state.player.power ? state.player.power : startingPower(state && state.kidMode)
    };
  }

  function resetRunSave(save) {
    if (!save) return save;
    save.lastLevel = 0;
    return save;
  }

  function heartsLabel(lives) {
    var shown = Math.min(5, Math.max(0, lives || 0));
    var hearts = "";
    for (var i = 0; i < shown; i++) hearts += "♥";
    if (lives > 5) hearts += "+" + (lives - 5);
    return hearts || "0";
  }

  function createPlayerRun(kidMode) {
    var power = startingPower(kidMode);
    return {
      lives: startingLives(kidMode),
      score: 0,
      treats: 0,
      power: power,
      powerUp: power,
      levelIndex: 0,
      checkpoint: null,
      checkpointX: null,
      checkpointY: null,
      gameOver: false,
      finished: false
    };
  }

  function createMatch(opts) {
    opts = opts || {};
    var kidMode = !!opts.kidMode;
    var playerCount = opts.playerCount === 2 ? 2 : 1;
    return {
      playerCount: playerCount,
      activeIndex: 0,
      kidMode: kidMode,
      players: [createPlayerRun(kidMode), createPlayerRun(kidMode)]
    };
  }

  function resetMatch(match) {
    if (!match) return createMatch();
    match.activeIndex = 0;
    match.players = [createPlayerRun(match.kidMode), createPlayerRun(match.kidMode)];
    return match;
  }

  function otherPlayerIndex(match) {
    return match && match.activeIndex === 0 ? 1 : 0;
  }

  function snapshotPlayerFromState(player, state) {
    if (!player || !state) return player;
    player.lives = state.lives;
    player.score = state.score;
    player.treats = state.treats;
    player.power = state.player && state.player.power ? state.player.power : player.power;
    player.powerUp = player.power;
    player.levelIndex = state.levelIndex;
    player.checkpointX = state.checkpointX;
    player.checkpointY = state.checkpointY;
    player.checkpoint = { x: state.checkpointX, y: state.checkpointY };
    return player;
  }

  function runOptsFromPlayer(player, extra) {
    extra = extra || {};
    var opts = {
      lives: player && player.lives != null ? player.lives : startingLives(extra.kidMode),
      score: player && player.score ? player.score : 0,
      treats: player && player.treats ? player.treats : 0,
      power: player && player.power ? player.power : startingPower(extra.kidMode)
    };
    if (player && player.checkpointX != null && player.checkpointY != null) {
      opts.checkpointX = player.checkpointX;
      opts.checkpointY = player.checkpointY;
    }
    if (extra.kidMode != null) opts.kidMode = extra.kidMode;
    if (extra.heroId != null) opts.heroId = extra.heroId;
    if (extra.onSound) opts.onSound = extra.onSound;
    if (extra.onWin) opts.onWin = extra.onWin;
    if (extra.onLose) opts.onLose = extra.onLose;
    if (extra.onLifeLost) opts.onLifeLost = extra.onLifeLost;
    return opts;
  }

  function handleMatchDeath(match, state) {
    if (!match || !state) return { type: "respawn", playerIndex: 0 };
    var me = match.players[match.activeIndex];
    snapshotPlayerFromState(me, state);
    if (me.lives <= 0) {
      me.lives = 0;
      me.gameOver = true;
      me.power = startingPower(match.kidMode);
      me.powerUp = me.power;
      return { type: "gameOver", playerIndex: match.activeIndex, player: me };
    }
    me.power = startingPower(match.kidMode);
    me.powerUp = me.power;
    if (match.playerCount === 2) {
      var otherIdx = otherPlayerIndex(match);
      var other = match.players[otherIdx];
      if (other && !other.gameOver && !other.finished) {
        match.activeIndex = otherIdx;
        return { type: "handoff", playerIndex: otherIdx, player: other };
      }
    }
    return { type: "respawn", playerIndex: match.activeIndex, player: me };
  }

  function handleMatchWin(match, state) {
    if (!match || !state) return { type: "continue", playerIndex: 0, levelIndex: 0 };
    var me = match.players[match.activeIndex];
    snapshotPlayerFromState(me, state);
    var clearedIndex = state.levelIndex;
    var campaignDone = clearedIndex >= Levels.LEVEL_COUNT - 1;
    if (campaignDone) {
      me.finished = true;
    } else {
      me.levelIndex = clearedIndex + 1;
      me.treats = 0;
      me.checkpoint = null;
      me.checkpointX = null;
      me.checkpointY = null;
    }
    return {
      type: campaignDone ? "campaignComplete" : "continue",
      playerIndex: match.activeIndex,
      player: me,
      levelIndex: me.levelIndex,
      clearedIndex: clearedIndex
    };
  }

  function handleMatchAfterGameOver(match) {
    if (!match || match.playerCount !== 2) {
      return { type: "reset1p" };
    }
    var otherIdx = otherPlayerIndex(match);
    var other = match.players[otherIdx];
    if (other && !other.gameOver && !other.finished) {
      match.activeIndex = otherIdx;
      return { type: "handoff", playerIndex: otherIdx, player: other };
    }
    var p1 = match.players[0];
    var p2 = match.players[1];
    var winner = p1.score === p2.score ? -1 : (p1.score > p2.score ? 0 : 1);
    return { type: "matchOver", winner: winner, players: match.players };
  }

  function handleMatchAfterCampaign(match) {
    if (!match || match.playerCount !== 2) {
      return { type: "map" };
    }
    match.players[match.activeIndex].finished = true;
    return handleMatchAfterGameOver(match);
  }

  function createGameState(levelIndex, opts) {
    opts = opts || {};
    var level = Levels.getLevel(levelIndex);
    var kidMode = !!opts.kidMode;
    var startLives = opts.lives != null ? opts.lives : startingLives(kidMode);
    var startPower = opts.power || startingPower(kidMode);
    var ents = cloneEntities(level);
    var ph = startPower === "small" ? P.smallH : P.bigH;
    var pw = startPower === "small" ? P.smallW : P.bigW;
    var spawnX = level.spawnX;
    var spawnY = level.spawnY;
    if (opts.checkpointX != null && opts.checkpointY != null) {
      spawnX = opts.checkpointX;
      spawnY = opts.checkpointY;
      for (var cpi = 0; cpi < ents.checkpoints.length; cpi++) {
        if (ents.checkpoints[cpi].x - 12 <= spawnX + 1) ents.checkpoints[cpi].active = true;
      }
    }

    var bonusState = null;
    if (level.bonusRoom) {
      bonusState = {
        active: false,
        entryPipeX: level.bonusRoom.entryPipeX,
        entryPipeY: level.bonusRoom.entryPipeY,
        exitX: level.bonusRoom.exitX,
        exitY: level.bonusRoom.exitY,
        exitPipeX: level.bonusRoom.exitPipeX,
        exitPipeY: level.bonusRoom.exitPipeY,
        width: level.bonusRoom.width,
        grid: Levels.cloneGrid(level.bonusRoom.grid),
        spawnX: level.bonusRoom.spawnX,
        spawnY: level.bonusRoom.spawnY,
        treats: level.bonusRoom.treats.map(function (t, i) {
          return { id: "b" + i, x: t.x, y: t.y, collected: false, phase: i * 0.4 };
        }),
        kittens: level.bonusRoom.kittens.map(function (k) {
          return { id: k.id, x: k.x, y: k.y, found: false, phase: 0 };
        }),
        entered: false
      };
    }

    return {
      level: level,
      levelIndex: level.index,
      levelNumber: level.index + 1,
      code: level.code,
      world: level.world,
      stage: level.stage,
      grid: Levels.cloneGrid(level.grid),
      multiHits: {},
      bumpedBlocks: [],
      width: level.width,
      height: level.height,
      time: 0,
      phase: "playing", // playing | win_slide | win_walk | bridge_drop | won | dying | lost
      phaseTimer: 0,
      kidMode: kidMode,
      score: opts.score || 0,
      treats: opts.treats != null ? Math.max(0, Math.round(opts.treats)) : 0,
      kittensFound: 0,
      lives: startLives,
      maxLives: startLives,
      heroId: opts.heroId === 1 ? 1 : 0,
      checkpointX: spawnX,
      checkpointY: spawnY,
      player: {
        x: spawnX,
        y: spawnY - ph,
        vx: 0,
        vy: 0,
        w: pw,
        h: ph,
        facing: 1,
        onGround: false,
        coyote: 0,
        jumpBuffer: 0,
        moveHold: 0,
        power: startPower, // small | big | yarn
        starTimer: 0,
        invuln: 1.0,
        yarnCooldown: 0,
        anim: 0,
        stompCombo: 0,
        standingPlatform: null
      },
      treatsList: ents.treats,
      kittensList: ents.kittens,
      enemies: ents.enemies,
      movingPlatforms: ents.movingPlatforms,
      checkpoints: ents.checkpoints,
      boss: ents.boss,
      axe: ents.axe,
      bridge: ents.bridge,
      bridgeDropIndex: 0,
      rescueX: ents.rescueX,
      rescueY: ents.rescueY,
      items: [],       // moving power-ups spawned from blocks
      projectiles: [], // yarn balls & boss lint puffs
      particles: [],   // sparks, crumbs, confetti
      popups: [],      // floating text popups
      bonusRoom: bonusState,
      inBonus: false,
      cameraX: 0,
      shake: 0,
      flagSlideY: level.flagTopY ? level.flagTopY * TILE : 0,
      flagBonusDone: false,
      catRescuedNow: false,
      jumpHeldPrev: false,
      yarnHeldPrev: false,
      callbacks: {
        onSound: opts.onSound || function () {},
        onWin: opts.onWin || function () {},
        onLose: opts.onLose || function () {},
        onLifeLost: opts.onLifeLost || null
      },
      endNotified: false
    };
  }

  function activeGrid(state) {
    return state.inBonus && state.bonusRoom ? state.bonusRoom.grid : state.grid;
  }

  function activeWidth(state) {
    return state.inBonus && state.bonusRoom ? state.bonusRoom.width : state.width;
  }

  function activeTreats(state) {
    return state.inBonus && state.bonusRoom ? state.bonusRoom.treats : state.treatsList;
  }

  function activeKittens(state) {
    return state.inBonus && state.bonusRoom ? state.bonusRoom.kittens : state.kittensList;
  }

  function sound(state, name, arg) {
    if (state.callbacks && state.callbacks.onSound) {
      state.callbacks.onSound(name, arg);
    }
  }

  function addPopup(state, x, y, text, color) {
    state.popups.push({
      x: x,
      y: y,
      text: text,
      color: color || "#ffe66d",
      life: 0.9,
      maxLife: 0.9
    });
  }

  function addBurst(state, x, y, color, count, speed) {
    var n = count || 8;
    var sp = speed || 180;
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      var v = sp * (0.45 + Math.random() * 0.7);
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v - 90,
        size: 5 + Math.random() * 5,
        color: color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 650,
        shape: "circle"
      });
    }
  }

  function addConfetti(state, x, y, count) {
    var colors = ["#ff4d6d", "#ff9a1f", "#ffd60a", "#2ec45a", "#2f8cff", "#b14cff", "#ffffff"];
    for (var i = 0; i < (count || 28); i++) {
      state.particles.push({
        x: x + (Math.random() - 0.5) * 140,
        y: y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 280,
        vy: -180 - Math.random() * 340,
        size: 6 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 1.4 + Math.random() * 0.9,
        maxLife: 2.3,
        gravity: 340,
        shape: "rect"
      });
    }
  }

  function setPlayerPower(state, nextPower) {
    var p = state.player;
    var prevBottom = p.y + p.h;
    p.power = nextPower;
    p.w = nextPower === "small" ? P.smallW : P.bigW;
    p.h = nextPower === "small" ? P.smallH : P.bigH;
    p.y = prevBottom - p.h;
  }

  function getTileAt(grid, col, row) {
    if (row < 0 || row >= grid.length || col < 0 || col >= grid[0].length) return ".";
    return grid[row][col];
  }

  function setTileAt(grid, col, row, ch) {
    if (row >= 0 && row < grid.length && col >= 0 && col < grid[0].length) {
      grid[row][col] = ch;
    }
  }

  function spawnItem(state, kind, col, row) {
    var x = col * TILE + (TILE - 26) / 2;
    var y = row * TILE - 28;
    state.items.push({
      kind: kind, // catnip | yarn | star | oneup
      x: x,
      y: y,
      w: 26,
      h: 26,
      vx: kind === "catnip" || kind === "oneup" || kind === "star" ? 85 : 0,
      vy: kind === "star" ? -260 : -140,
      rise: 0.25,
      alive: true
    });
    sound(state, "powerupAppear");
  }

  function hitBlock(state, col, row) {
    var g = activeGrid(state);
    var ch = getTileAt(g, col, row);
    var cx = (col + 0.5) * TILE;
    var cy = (row + 0.5) * TILE;

    if (ch === "U" || ch === "X" || ch === "L" || ch === "R" || ch === "l" || ch === "r" || ch === "G" || ch === "D") {
      sound(state, "bump");
      return;
    }

    state.bumpedBlocks.push({ col: col, row: row, timer: 0.16, inBonus: state.inBonus });

    if (ch === "?") {
      setTileAt(g, col, row, "U");
      state.treats += 1;
      state.score += 100;
      sound(state, "treat");
      addPopup(state, cx, cy - 20, "+100 🐟", "#ffe66d");
      addBurst(state, cx, cy - 16, "#ffd60a", 8, 170);
      if (state.treats > 0 && state.treats % 50 === 0) {
        state.lives += 1;
        sound(state, "oneUp");
        addPopup(state, cx, cy - 42, "1-UP! 💛", "#70f5a8");
      }
      return;
    }

    if (ch === "M") {
      var key = (state.inBonus ? "b" : "m") + col + "," + row;
      var hits = (state.multiHits[key] || 0) + 1;
      state.multiHits[key] = hits;
      state.treats += 1;
      state.score += 100;
      sound(state, "treat");
      addPopup(state, cx, cy - 20, "+100 🐟", "#ffe66d");
      addBurst(state, cx, cy - 16, "#ffd60a", 6, 150);
      if (hits >= 5) setTileAt(g, col, row, "U");
      return;
    }

    if (ch === "P") {
      setTileAt(g, col, row, "U");
      var kind = state.player.power === "small" ? "catnip" : "yarn";
      spawnItem(state, kind, col, row);
      return;
    }

    if (ch === "S") {
      setTileAt(g, col, row, "U");
      spawnItem(state, "star", col, row);
      return;
    }

    if (ch === "1") {
      setTileAt(g, col, row, "U");
      spawnItem(state, "oneup", col, row);
      return;
    }

    if (ch === "B") {
      if (state.player.power !== "small") {
        setTileAt(g, col, row, ".");
        state.score += 50;
        sound(state, "breakBlock");
        addBurst(state, cx, cy, state.level.palette.brick, 10, 240);
      } else {
        sound(state, "bump");
      }
    }
  }

  function hurtPlayer(state, sourceX) {
    var p = state.player;
    if (p.invuln > 0 || p.starTimer > 0 || state.phase !== "playing") return;

    if (p.power !== "small") {
      setPlayerPower(state, "small");
      p.invuln = 2.0;
      p.vy = -260;
      p.vx = (p.x < (sourceX || p.x) ? -140 : 140);
      state.shake = 0.2;
      sound(state, "hurt");
      addPopup(state, p.x + p.w / 2, p.y - 10, "MEOW!", "#ff8fab");
      return;
    }

    loseLife(state);
  }

  function loseLife(state) {
    if (state.phase !== "playing") return;
    state.lives -= 1;
    state.shake = 0.25;
    if (state.lives <= 0) {
      state.lives = 0;
      state.phase = "dying";
      state.phaseTimer = 1.05;
      state.player.vy = -520;
      state.player.vx = 0;
      sound(state, "levelFail");
    } else {
      /* Reset power immediately so the HUD and 2P handoff match 1P shrink rules. */
      var p = state.player;
      state.inBonus = false;
      p.power = state.kidMode ? "big" : "small";
      p.w = p.power === "small" ? P.smallW : P.bigW;
      p.h = p.power === "small" ? P.smallH : P.bigH;
      p.vx = 0;
      p.vy = 0;
      p.stompCombo = 0;
      sound(state, "hurt");
      if (state.callbacks && typeof state.callbacks.onLifeLost === "function") {
        var switched = state.callbacks.onLifeLost({
          lives: state.lives,
          score: state.score,
          treats: state.treats,
          levelIndex: state.levelIndex,
          code: state.code,
          checkpointX: state.checkpointX,
          checkpointY: state.checkpointY
        });
        if (switched) {
          state.phase = "handoff";
          return;
        }
      }
      /* Respawn softly at checkpoint or level start with brief invincibility! */
      p.x = state.checkpointX;
      p.y = state.checkpointY - p.h;
      p.invuln = 2.4;
      addPopup(state, p.x + p.w / 2, p.y - 12, state.lives + " ♥ left!", "#ff8fab");
    }
  }

  function finishLevelWin(state) {
    if (state.endNotified) return;
    state.phase = "won";
    state.endNotified = true;
    addConfetti(state, state.player.x + state.player.w / 2, state.player.y - 40, 42);
    if (state.callbacks && state.callbacks.onWin) {
      state.callbacks.onWin({
        index: state.levelIndex,
        code: state.code,
        score: state.score,
        treats: state.treats,
        kittens: state.kittensFound,
        rescueCat: state.level.rescueCat
      });
    }
  }

  function finishLevelLose(state) {
    if (state.endNotified) return;
    state.phase = "lost";
    state.endNotified = true;
    if (state.callbacks && state.callbacks.onLose) {
      state.callbacks.onLose({
        index: state.levelIndex,
        code: state.code,
        score: state.score,
        treats: state.treats
      });
    }
  }

  function moveAndCollidePlayer(state, dt) {
    var p = state.player;
    var g = activeGrid(state);
    var w = activeWidth(state);
    var prevBottom = p.y + p.h;

    /* Horizontal */
    p.x += p.vx * dt;
    if (p.x < 4) { p.x = 4; p.vx = 0; }
    var maxX = w * TILE - p.w - 4;
    if (p.x > maxX) { p.x = maxX; p.vx = 0; }

    var topRow = Math.floor((p.y + 3) / TILE);
    var botRow = Math.floor((p.y + p.h - 3) / TILE);
    if (p.vx > 0) {
      var rightCol = Math.floor((p.x + p.w) / TILE);
      for (var r = topRow; r <= botRow; r++) {
        var chR = getTileAt(g, rightCol, r);
        if (isSolidChar(chR) && !isOneWayChar(chR)) {
          p.x = rightCol * TILE - p.w - 0.01;
          p.vx = 0;
          break;
        }
      }
    } else if (p.vx < 0) {
      var leftCol = Math.floor(p.x / TILE);
      for (var r2 = topRow; r2 <= botRow; r2++) {
        var chL = getTileAt(g, leftCol, r2);
        if (isSolidChar(chL) && !isOneWayChar(chL)) {
          p.x = (leftCol + 1) * TILE + 0.01;
          p.vx = 0;
          break;
        }
      }
    }

    /* Vertical */
    p.onGround = false;
    p.standingPlatform = null;
    p.y += p.vy * dt;
    var leftC = Math.floor((p.x + 3) / TILE);
    var rightC = Math.floor((p.x + p.w - 3) / TILE);

    if (p.vy >= 0) {
      var bRow = Math.floor((p.y + p.h) / TILE);
      for (var c = leftC; c <= rightC; c++) {
        var chB = getTileAt(g, c, bRow);
        if (isBouncyChar(chB) && prevBottom <= bRow * TILE + 18) {
          p.y = bRow * TILE - p.h;
          p.vy = P.bounceVel;
          p.onGround = false;
          p.stompCombo = 0;
          sound(state, "bounce");
          addBurst(state, p.x + p.w / 2, bRow * TILE, "#ffffff", 8, 160);
          return;
        }
        if (isSolidChar(chB)) {
          if (isOneWayChar(chB) && prevBottom > bRow * TILE + 14) continue;
          p.y = bRow * TILE - p.h;
          p.vy = 0;
          p.onGround = true;
          p.stompCombo = 0;
          break;
        }
      }

      /* Moving platforms (only in main world) */
      if (!state.inBonus && !p.onGround) {
        for (var i = 0; i < state.movingPlatforms.length; i++) {
          var mp = state.movingPlatforms[i];
          var overlapX = p.x + p.w > mp.x + 2 && p.x < mp.x + mp.w - 2;
          if (overlapX && prevBottom <= mp.y + 14 && p.y + p.h >= mp.y) {
            p.y = mp.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.standingPlatform = mp;
            p.stompCombo = 0;
            break;
          }
        }
      }
    } else {
      var tRow = Math.floor(p.y / TILE);
      for (var c2 = leftC; c2 <= rightC; c2++) {
        var chT = getTileAt(g, c2, tRow);
        if (isSolidChar(chT) && !isOneWayChar(chT)) {
          p.y = (tRow + 1) * TILE;
          p.vy = 40;
          hitBlock(state, c2, tRow);
          break;
        }
      }
    }
  }

  function updateMovingPlatforms(state, dt) {
    for (var i = 0; i < state.movingPlatforms.length; i++) {
      var mp = state.movingPlatforms[i];
      var ox = mp.x;
      var oy = mp.y;
      var offset = Math.sin(state.time * mp.speed + mp.phase) * mp.range;
      if (mp.axis === "x") mp.x = mp.baseX + offset;
      else mp.y = mp.baseY + offset;
      mp.dx = mp.x - ox;
      mp.dy = mp.y - oy;
    }
    if (state.player.standingPlatform && !state.inBonus) {
      var sp = state.player.standingPlatform;
      state.player.x += sp.dx;
      state.player.y += sp.dy;
    }
  }

  function updateItems(state, dt) {
    var g = activeGrid(state);
    var p = state.player;
    for (var i = state.items.length - 1; i >= 0; i--) {
      var it = state.items[i];
      if (!it.alive) { state.items.splice(i, 1); continue; }
      if (it.rise > 0) {
        it.rise -= dt;
        it.y -= 55 * dt;
        continue;
      }
      it.vy = Math.min(P.maxFall, it.vy + P.gravity * dt);
      it.x += it.vx * dt;
      var cMid = it.vx >= 0 ? Math.floor((it.x + it.w) / TILE) : Math.floor(it.x / TILE);
      var rMid = Math.floor((it.y + it.h / 2) / TILE);
      if (isSolidChar(getTileAt(g, cMid, rMid)) && !isOneWayChar(getTileAt(g, cMid, rMid))) {
        it.vx = -it.vx;
      }
      it.y += it.vy * dt;
      var br = Math.floor((it.y + it.h) / TILE);
      var bc = Math.floor((it.x + it.w / 2) / TILE);
      if (it.vy >= 0 && isSolidChar(getTileAt(g, bc, br))) {
        it.y = br * TILE - it.h;
        it.vy = it.kind === "star" ? -420 : 0;
      }
      if (it.y > ROWS * TILE + 80) {
        it.alive = false;
        continue;
      }
      if (aabbOverlap(p, it)) {
        it.alive = false;
        var cx = it.x + it.w / 2;
        var cy = it.y;
        if (it.kind === "catnip") {
          if (p.power === "small") setPlayerPower(state, "big");
          state.score += 1000;
          sound(state, "powerup");
          addPopup(state, cx, cy, "SUPER CAT! +1000", "#70f5a8");
          addBurst(state, cx, cy, "#70f5a8", 12, 200);
        } else if (it.kind === "yarn") {
          setPlayerPower(state, "yarn");
          state.score += 1000;
          sound(state, "powerup");
          addPopup(state, cx, cy, "YARN PAW! +1000", "#ff9ce3");
          addBurst(state, cx, cy, "#ff9ce3", 12, 220);
        } else if (it.kind === "star") {
          p.starTimer = 9.0;
          state.score += 1000;
          sound(state, "powerup");
          addPopup(state, cx, cy, "RAINBOW STAR!", "#ffe66d");
          addBurst(state, cx, cy, "#ffd60a", 16, 260);
        } else if (it.kind === "oneup") {
          state.lives += 1;
          sound(state, "oneUp");
          addPopup(state, cx, cy, "1-UP! 🐟", "#ffd60a");
          addBurst(state, cx, cy, "#ffd60a", 14, 220);
        }
      }
    }
  }

  function updateProjectiles(state, dt) {
    var g = activeGrid(state);
    var w = activeWidth(state);
    var p = state.player;
    for (var i = state.projectiles.length - 1; i >= 0; i--) {
      var pr = state.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0 || pr.x < -40 || pr.x > w * TILE + 40 || pr.y > ROWS * TILE + 60) {
        state.projectiles.splice(i, 1);
        continue;
      }

      if (pr.kind === "yarn") {
        pr.vy = Math.min(580, pr.vy + 1150 * dt);
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.rot += dt * 12 * (pr.vx >= 0 ? 1 : -1);

        var col = Math.floor((pr.x + (pr.vx > 0 ? pr.w : 0)) / TILE);
        var rowMid = Math.floor((pr.y + pr.h / 2) / TILE);
        if (isSolidChar(getTileAt(g, col, rowMid)) && !isOneWayChar(getTileAt(g, col, rowMid))) {
          addBurst(state, pr.x + pr.w / 2, pr.y + pr.h / 2, "#ff7aa2", 6, 120);
          state.projectiles.splice(i, 1);
          continue;
        }
        var rowBot = Math.floor((pr.y + pr.h) / TILE);
        var colMid = Math.floor((pr.x + pr.w / 2) / TILE);
        if (pr.vy >= 0 && isSolidChar(getTileAt(g, colMid, rowBot))) {
          pr.y = rowBot * TILE - pr.h;
          pr.vy = -340;
        }

        /* Hit enemies */
        var hit = false;
        if (!state.inBonus) {
          for (var ei = 0; ei < state.enemies.length; ei++) {
            var e = state.enemies[ei];
            if (!e.alive || e.squished > 0) continue;
            if (aabbOverlap(pr, e)) {
              e.alive = false;
              state.score += 200;
              sound(state, "stomp");
              addBurst(state, e.x + e.w / 2, e.y + e.h / 2, "#ff9ce3", 10, 190);
              addPopup(state, e.x + e.w / 2, e.y, "+200", "#ff9ce3");
              hit = true;
              break;
            }
          }
          if (!hit && state.boss && state.boss.alive && !state.boss.falling) {
            if (aabbOverlap(pr, state.boss)) {
              state.boss.hp -= 1;
              state.boss.hitFlash = 0.25;
              sound(state, "bossHit");
              addBurst(state, pr.x, pr.y, "#ffd60a", 12, 220);
              hit = true;
              if (state.boss.hp <= 0) {
                triggerBridgeDrop(state, true);
              }
            }
          }
        }
        if (hit) {
          state.projectiles.splice(i, 1);
        }
      } else if (pr.kind === "lint") {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.rot += dt * 6;
        if (aabbOverlap(pr, p)) {
          state.projectiles.splice(i, 1);
          if (p.starTimer > 0) {
            addBurst(state, pr.x, pr.y, "#ffd60a", 8, 150);
          } else {
            hurtPlayer(state, pr.x);
          }
        }
      }
    }
  }

  function updateEnemies(state, dt) {
    if (state.inBonus) return;
    var g = state.grid;
    var p = state.player;
    var camLeft = state.cameraX - 180;
    var camRight = state.cameraX + 1200;

    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (!e.alive) continue;
      if (e.squished > 0) {
        e.squished -= dt;
        if (e.squished <= 0) e.alive = false;
        continue;
      }

      /* Wake up enemies near the screen */
      if (e.x < camLeft || e.x > camRight) continue;

      if (e.kind === "plant") {
        var nearPipe = Math.abs((p.x + p.w / 2) - e.x) < TILE * 1.45;
        if (e.plantDir === 1) {
          e.plantOffset += 46 * dt;
          if (e.plantOffset >= 38) {
            e.plantOffset = 38;
            e.plantTimer -= dt;
            if (e.plantTimer <= 0) { e.plantDir = -1; e.plantTimer = 1.25; }
          }
        } else {
          e.plantOffset -= 46 * dt;
          if (e.plantOffset <= 0) {
            e.plantOffset = 0;
            if (!nearPipe) {
              e.plantTimer -= dt;
              if (e.plantTimer <= 0) { e.plantDir = 1; e.plantTimer = 1.1; }
            }
          }
        }
        e.y = e.pipeTopY - e.plantOffset;
        if (e.plantOffset > 8 && aabbOverlap(p, { x: e.x - 12, y: e.y + 4, w: 24, h: e.h - 4 })) {
          if (p.starTimer > 0) {
            e.alive = false;
            state.score += 200;
            sound(state, "stomp");
            addBurst(state, e.x, e.y + 16, "#ff7aa2", 10, 180);
          } else {
            hurtPlayer(state, e.x);
          }
        }
        continue;
      }

      /* Grounded enemies */
      var speedMult = state.kidMode ? 0.72 : 1.0;
      e.vy = Math.min(P.maxFall, e.vy + P.gravity * dt);
      e.x += e.vx * speedMult * dt;
      e.facing = e.vx < 0 ? -1 : 1;

      var wallCol = e.vx > 0 ? Math.floor((e.x + e.w) / TILE) : Math.floor(e.x / TILE);
      var midRow = Math.floor((e.y + e.h / 2) / TILE);
      if (isSolidChar(getTileAt(g, wallCol, midRow)) && !isOneWayChar(getTileAt(g, wallCol, midRow))) {
        e.vx = -e.vx;
      }

      /* Turn around at edges unless kicked shell! */
      if (!e.shellMoving) {
        var aheadCol = e.vx > 0 ? Math.floor((e.x + e.w + 4) / TILE) : Math.floor((e.x - 4) / TILE);
        var footRow = Math.floor((e.y + e.h + 4) / TILE);
        var floorCh = getTileAt(g, aheadCol, footRow);
        if (!isSolidChar(floorCh) && !isBouncyChar(floorCh)) {
          e.vx = -e.vx;
        }
      }

      e.y += e.vy * dt;
      var br = Math.floor((e.y + e.h) / TILE);
      var bc = Math.floor((e.x + e.w / 2) / TILE);
      if (e.vy >= 0 && isSolidChar(getTileAt(g, bc, br))) {
        e.y = br * TILE - e.h;
        e.vy = 0;
        if (e.kind === "spider") {
          e.hopTimer -= dt;
          if (e.hopTimer <= 0) {
            e.vy = -340;
            e.hopTimer = 1.15;
          }
        }
      }

      if (e.y > ROWS * TILE + 80) {
        e.alive = false;
        continue;
      }

      /* Shell bowls through other enemies! */
      if (e.shellMoving) {
        for (var j = 0; j < state.enemies.length; j++) {
          if (i === j) continue;
          var o = state.enemies[j];
          if (!o.alive || o.squished > 0) continue;
          if (aabbOverlap(e, o)) {
            o.alive = false;
            state.score += 300;
            sound(state, "kick");
            addBurst(state, o.x + o.w / 2, o.y + o.h / 2, "#ffd60a", 10, 210);
            addPopup(state, o.x + o.w / 2, o.y, "+300!", "#ffd60a");
          }
        }
      }

      /* Player interaction — generous stomp hitbox! */
      var stompBox = { x: e.x - 4, y: e.y - 4, w: e.w + 8, h: e.h + 4 };
      if (!aabbOverlap(p, stompBox)) continue;

      if (p.starTimer > 0) {
        e.alive = false;
        state.score += 200;
        sound(state, "stomp");
        addBurst(state, e.x + e.w / 2, e.y + e.h / 2, "#ffd60a", 12, 220);
        addPopup(state, e.x + e.w / 2, e.y, "+200", "#ffd60a");
        continue;
      }

      var playerFallingOnto = p.vy > 0 && (p.y + p.h - p.vy * dt) <= e.y + e.h * 0.62;
      if (playerFallingOnto) {
        p.vy = -440;
        p.stompCombo = (p.stompCombo || 0) + 1;
        var pts = 100 * Math.min(8, Math.pow(2, p.stompCombo - 1));
        state.score += pts;
        if (e.kind === "turtle" && !e.shell) {
          e.shell = true;
          e.shellMoving = false;
          e.vx = 0;
          e.h = 24;
          e.y += 8;
          sound(state, "stomp");
          addPopup(state, e.x + e.w / 2, e.y, "SHELL! +" + pts, "#70f5a8");
        } else if (e.kind === "turtle" && e.shell && e.shellMoving) {
          e.shellMoving = false;
          e.vx = 0;
          sound(state, "stomp");
        } else {
          e.squished = 0.28;
          e.vx = 0;
          sound(state, "stomp");
          addBurst(state, e.x + e.w / 2, e.y + e.h / 2, "#ffffff", 7, 140);
          addPopup(state, e.x + e.w / 2, e.y, "+" + pts, "#ffe66d");
        }
      } else if (e.shell && !e.shellMoving) {
        /* Kick stationary shell! */
        e.shellMoving = true;
        e.vx = p.x + p.w / 2 < e.x + e.w / 2 ? 320 : -320;
        p.invuln = 0.18;
        sound(state, "kick");
        addPopup(state, e.x + e.w / 2, e.y, "ZOOM!", "#70f5a8");
      } else {
        hurtPlayer(state, e.x + e.w / 2);
      }
    }
  }

  function triggerBridgeDrop(state, fromYarn) {
    if (!state.boss || state.boss.falling) return;
    state.boss.falling = true;
    state.boss.alive = false;
    state.boss.vy = -220;
    state.boss.vx = 0;
    if (state.axe) state.axe.pressed = true;
    state.phase = "bridge_drop";
    state.phaseTimer = 0;
    state.bridgeDropIndex = 0;
    state.score += fromYarn ? 3000 : 2500;
    sound(state, "bridgeDrop");
    addBurst(state, state.boss.x + state.boss.w / 2, state.boss.y + state.boss.h / 2, "#ffd60a", 18, 250);
    addPopup(state, state.boss.x + state.boss.w / 2, state.boss.y - 16, fromYarn ? "BONKED! +3000" : "BYE-BYE!", "#ffe66d");
  }

  function updateBoss(state, dt) {
    var b = state.boss;
    if (!b || state.inBonus) return;
    var p = state.player;

    if (b.hitFlash > 0) b.hitFlash -= dt;

    if (b.falling) {
      b.vy += 900 * dt;
      b.y += b.vy * dt;
      return;
    }

    if (!b.alive) return;

    /* Activate when player nears the arena */
    if (Math.abs(p.x - b.x) > TILE * 18) return;

    var mult = state.kidMode ? 0.72 : 1.0;
    b.x += b.vx * mult * dt;
    if (b.x < b.minX) { b.x = b.minX; b.vx = Math.abs(b.vx); }
    if (b.x > b.maxX) { b.x = b.maxX; b.vx = -Math.abs(b.vx); }

    b.vy = Math.min(P.maxFall, b.vy + P.gravity * dt);
    b.y += b.vy * dt;
    var groundTop = (state.bridge ? state.bridge.y : 10) * TILE;
    if (b.y + b.h >= groundTop) {
      b.y = groundTop - b.h;
      b.vy = 0;
    }

    b.jumpTimer -= dt;
    if (b.jumpTimer <= 0 && b.y + b.h >= groundTop - 2) {
      b.vy = -440;
      b.jumpTimer = state.kidMode ? 2.8 : Math.max(1.5, 2.5 - state.world * 0.1);
    }

    b.throwTimer -= dt;
    if (b.throwTimer <= 0 && Math.abs(p.x - b.x) < TILE * 14) {
      var dir = p.x < b.x ? -1 : 1;
      state.projectiles.push({
        kind: "lint",
        x: b.x + b.w / 2,
        y: b.y + 18,
        w: 18,
        h: 18,
        vx: dir * (130 + state.world * 12) * mult,
        vy: -10,
        rot: 0,
        life: 3.6
      });
      b.throwTimer = state.kidMode ? 3.2 : Math.max(1.5, 2.6 - state.world * 0.12);
    }

    if (aabbOverlap(p, b)) {
      if (p.starTimer > 0) {
        triggerBridgeDrop(state, true);
      } else {
        hurtPlayer(state, b.x + b.w / 2);
      }
    }

    /* Check Axe / Drop Button touch */
    if (state.axe && !state.axe.pressed) {
      var axBox = { x: state.axe.x * TILE, y: state.axe.y * TILE, w: TILE, h: TILE };
      if (aabbOverlap(p, axBox)) {
        triggerBridgeDrop(state, false);
      }
    }
  }

  function updateCollectibles(state, dt) {
    var p = state.player;
    var treats = activeTreats(state);
    for (var i = 0; i < treats.length; i++) {
      var t = treats[i];
      if (t.collected) continue;
      if (Math.hypot((p.x + p.w / 2) - t.x, (p.y + p.h / 2) - t.y) < 28) {
        t.collected = true;
        state.treats += 1;
        state.score += 100;
        sound(state, "treat");
        addBurst(state, t.x, t.y, "#ffd60a", 6, 120);
        if (state.treats % 50 === 0) {
          state.lives += 1;
          sound(state, "oneUp");
          addPopup(state, t.x, t.y - 18, "1-UP! 💛", "#70f5a8");
        }
      }
    }

    var kittens = activeKittens(state);
    for (var k = 0; k < kittens.length; k++) {
      var kit = kittens[k];
      if (kit.found) continue;
      if (Math.hypot((p.x + p.w / 2) - kit.x, (p.y + p.h / 2) - kit.y) < 34) {
        kit.found = true;
        state.kittensFound += 1;
        state.score += 500;
        sound(state, "catRescue");
        addPopup(state, kit.x, kit.y - 18, "MEW! +500", "#ff9ce3");
        addConfetti(state, kit.x, kit.y, 14);
      }
    }

    if (!state.inBonus) {
      for (var c = 0; c < state.checkpoints.length; c++) {
        var cp = state.checkpoints[c];
        if (!cp.active && p.x + p.w / 2 >= cp.x - 18) {
          cp.active = true;
          state.checkpointX = cp.x - 12;
          state.checkpointY = cp.y + TILE;
          sound(state, "checkpoint");
          addPopup(state, cp.x, cp.y - 26, "CHECKPOINT!", "#70f5a8");
          addBurst(state, cp.x, cp.y - 8, "#ffd60a", 12, 180);
        }
      }
    }
  }

  function nearBonusPipe(state) {
    var br = state.bonusRoom;
    if (!br || state.inBonus || br.entered) return false;
    var p = state.player;
    if (!p.onGround) return false;
    var pcx = (p.x + p.w / 2) / TILE;
    var pby = (p.y + p.h) / TILE;
    return pcx >= br.entryPipeX - 0.55 && pcx <= br.entryPipeX + 2.55 && Math.abs(pby - br.entryPipeY) < 0.5;
  }

  function checkBonusPipes(state, input) {
    var br = state.bonusRoom;
    if (!br) return;
    var p = state.player;
    var pcx = (p.x + p.w / 2) / TILE;
    var pby = (p.y + p.h) / TILE;

    if (!state.inBonus && !br.entered && input.down && p.onGround) {
      if (pcx >= br.entryPipeX - 0.1 && pcx <= br.entryPipeX + 2.1 && Math.abs(pby - br.entryPipeY) < 0.35) {
        br.entered = true;
        state.inBonus = true;
        p.x = br.spawnX;
        p.y = br.spawnY;
        p.vx = 0;
        p.vy = 0;
        state.cameraX = 0;
        sound(state, "pipe");
        addPopup(state, p.x + 14, p.y - 10, "SECRET TREATS!", "#ffe66d");
      }
    } else if (state.inBonus && (input.right || input.down || input.jump)) {
      if (pcx >= br.exitPipeX - 0.35 && pcx <= br.exitPipeX + 2.2 && pby >= br.exitPipeY - 0.5) {
        state.inBonus = false;
        p.x = br.exitX - p.w / 2;
        p.y = br.exitY - p.h;
        p.vx = 0;
        p.vy = -260;
        sound(state, "pipe");
      }
    }
  }

  function checkFlagpole(state) {
    if (state.inBonus || state.level.flagX == null) return;
    var p = state.player;
    var fx = state.level.flagX * TILE + TILE / 2;
    if (p.x + p.w >= fx - 8 && p.x <= fx + 12 && p.y + p.h >= state.level.flagTopY * TILE - 20) {
      state.phase = "win_slide";
      state.phaseTimer = 0;
      p.vx = 0;
      p.vy = 0;
      p.x = fx - p.w / 2 - 8;
      var heightFrac = clamp(1 - (p.y - state.level.flagTopY * TILE) / ((state.level.flagBottomY - state.level.flagTopY) * TILE), 0, 1);
      var bonus = Math.round((200 + heightFrac * 1800) / 100) * 100;
      state.score += bonus;
      state.flagSlideY = clamp(p.y, state.level.flagTopY * TILE, state.level.flagBottomY * TILE);
      sound(state, "flagpole");
      addPopup(state, fx, p.y - 14, "FLAG! +" + bonus, "#ffe66d");
      addConfetti(state, fx, p.y, 20);
    }
  }

  function updateParticlesAndPopups(state, dt) {
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { state.particles.splice(i, 1); continue; }
      pt.vy += (pt.gravity || 0) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    for (var j = state.popups.length - 1; j >= 0; j--) {
      var pop = state.popups[j];
      pop.life -= dt;
      if (pop.life <= 0) { state.popups.splice(j, 1); continue; }
      pop.y -= 48 * dt;
    }
    for (var b = state.bumpedBlocks.length - 1; b >= 0; b--) {
      state.bumpedBlocks[b].timer -= dt;
      if (state.bumpedBlocks[b].timer <= 0) state.bumpedBlocks.splice(b, 1);
    }
  }

  /* ---------- Main Fixed-Step Update ---------- */
  function step(state, input, rawDt) {
    input = input || {};
    var dt = Math.min(0.05, Math.max(0.001, rawDt || 0.016));
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    updateParticlesAndPopups(state, dt);

    if (state.phase === "won" || state.phase === "lost" || state.phase === "handoff") {
      return state;
    }

    if (state.phase === "dying") {
      state.phaseTimer -= dt;
      state.player.vy += 1200 * dt;
      state.player.y += state.player.vy * dt;
      if (state.phaseTimer <= 0) finishLevelLose(state);
      return state;
    }

    if (state.phase === "win_slide") {
      var targetY = state.level.flagBottomY * TILE - state.player.h;
      if (state.player.y < targetY) {
        state.player.y = Math.min(targetY, state.player.y + 240 * dt);
        state.flagSlideY = Math.min(state.level.flagBottomY * TILE, state.flagSlideY + 240 * dt);
      } else {
        state.phase = "win_walk";
        state.phaseTimer = 0;
        state.catRescuedNow = true;
        sound(state, "catRescue");
      }
      return state;
    }

    if (state.phase === "win_walk") {
      var castleTarget = (state.level.castleX || (state.width - 4)) * TILE + 8;
      state.player.facing = 1;
      state.player.anim += dt * 10;
      state.player.x = Math.min(castleTarget, state.player.x + 150 * dt);
      state.phaseTimer += dt;
      if (state.player.x >= castleTarget - 2 || state.phaseTimer > 1.8) {
        finishLevelWin(state);
      }
      return state;
    }

    if (state.phase === "bridge_drop") {
      state.phaseTimer += dt;
      if (state.boss) updateBoss(state, dt);
      if (state.bridge && state.phaseTimer > state.bridgeDropIndex * 0.065) {
        var bx = state.bridge.endX - state.bridgeDropIndex;
        if (bx >= state.bridge.startX) {
          setTileAt(state.grid, bx, state.bridge.y, ".");
          addBurst(state, (bx + 0.5) * TILE, (state.bridge.y + 0.5) * TILE, state.level.palette.bridge, 4, 130);
          state.bridgeDropIndex++;
        }
      }
      if (state.phaseTimer > 1.15) {
        /* Hero trots to the freed Cat Friend / Rainbow Cat Queen! */
        var targetX = (state.rescueX || (state.width - 5) * TILE) - 34;
        state.player.facing = 1;
        state.player.anim += dt * 9;
        state.player.x = Math.min(targetX, state.player.x + 150 * dt);
        if (!state.catRescuedNow && state.player.x >= targetX - 6) {
          state.catRescuedNow = true;
          sound(state, "bossDefeat");
          addConfetti(state, targetX + 30, state.player.y - 30, 50);
          addPopup(state, targetX + 20, state.player.y - 30,
            state.level.rescueCat.queen ? "RAINBOW CAT QUEEN SAVED!" : state.level.rescueCat.name.toUpperCase() + " SAVED!",
            "#ffe66d");
        }
        if (state.phaseTimer > 2.8) {
          finishLevelWin(state);
        }
      }
      return state;
    }

    /* ---------- Playing Phase ---------- */
    var p = state.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.starTimer > 0) {
      p.starTimer = Math.max(0, p.starTimer - dt);
      if (Math.random() < 0.45) {
        var cols = ["#ff4d6d", "#ffd60a", "#2ec45a", "#2f8cff", "#b14cff"];
        state.particles.push({
          x: p.x + Math.random() * p.w,
          y: p.y + Math.random() * p.h,
          vx: (Math.random() - 0.5) * 40,
          vy: -20 - Math.random() * 40,
          size: 5,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 0.35,
          maxLife: 0.35,
          gravity: 0,
          shape: "circle"
        });
      }
    }
    if (p.yarnCooldown > 0) p.yarnCooldown = Math.max(0, p.yarnCooldown - dt);

    updateMovingPlatforms(state, dt);

    /* Horizontal movement */
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) p.moveHold = (p.moveHold || 0) + dt;
    else p.moveHold = 0;
    var autoSprint = !!input.touch || (p.moveHold >= 0.25);
    var sprinting = !!input.run || autoSprint;
    var maxSp = sprinting ? P.runSpeed : P.walkSpeed;
    var reversing = dir !== 0 && p.vx !== 0 && ((p.vx > 0 && dir < 0) || (p.vx < 0 && dir > 0));
    var accel = reversing
      ? (p.onGround ? 2700 : 1700)
      : (p.onGround ? 1950 : 1240);
    if (dir !== 0) {
      p.facing = dir;
      p.vx += dir * accel * dt;
      p.vx = clamp(p.vx, -maxSp, maxSp);
      p.anim += dt * (sprinting ? 14 : 10);
    } else {
      var fric = p.onGround ? 1980 : 360;
      if (Math.abs(p.vx) <= fric * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * fric * dt;
    }

    /* Coyote time + Jump buffer */
    var jumpPressed = !!input.jump && !state.jumpHeldPrev;
    state.jumpHeldPrev = !!input.jump;
    if (jumpPressed) p.jumpBuffer = 0.14;
    else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    if (p.onGround) p.coyote = 0.13;
    else p.coyote = Math.max(0, p.coyote - dt);

    if (p.jumpBuffer > 0 && p.coyote > 0) {
      p.vy = P.jumpVel;
      p.onGround = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.standingPlatform = null;
      sound(state, "jump", p.power !== "small");
    }

    /* Variable jump height when releasing early */
    if (!input.jump && p.vy < -260) {
      p.vy *= 0.86;
    }

    /* Throw Yarn Ball! */
    var yarnPressed = !!input.yarn && !state.yarnHeldPrev;
    state.yarnHeldPrev = !!input.yarn;
    if (yarnPressed && p.power === "yarn" && p.yarnCooldown <= 0 && state.projectiles.length < 4) {
      state.projectiles.push({
        kind: "yarn",
        x: p.x + (p.facing > 0 ? p.w - 4 : -12),
        y: p.y + 14,
        w: 16,
        h: 16,
        vx: p.facing * 400,
        vy: -120,
        rot: 0,
        life: 2.2
      });
      p.yarnCooldown = 0.24;
      sound(state, "yarn");
    }

    /* Gravity */
    p.vy = Math.min(P.maxFall, p.vy + P.gravity * dt);
    moveAndCollidePlayer(state, dt);

    /* Hazard tiles (lava/frost/magic glow in castles) */
    if (!state.inBonus) {
      var hRow = Math.floor((p.y + p.h - 4) / TILE);
      var hCol = Math.floor((p.x + p.w / 2) / TILE);
      if (getTileAt(state.grid, hCol, hRow) === "H") {
        loseLife(state);
        return state;
      }
    }

    /* Pit fall */
    if (p.y > ROWS * TILE + 60) {
      if (state.inBonus) {
        /* Safe fallback back to main level */
        state.inBonus = false;
        p.x = state.bonusRoom.exitX;
        p.y = state.bonusRoom.exitY - p.h;
      } else {
        loseLife(state);
        return state;
      }
    }

    checkBonusPipes(state, input);
    updateItems(state, dt);
    updateProjectiles(state, dt);
    updateEnemies(state, dt);
    updateBoss(state, dt);
    updateCollectibles(state, dt);
    checkFlagpole(state);

    /* Smooth horizontal camera target (renderer clamps to viewport width) */
    var desiredCam = Math.max(0, p.x - 280);
    state.cameraX += (desiredCam - state.cameraX) * Math.min(1, dt * 8);

    return state;
  }

  return {
    SAVE_KEY: SAVE_KEY,
    TILE: TILE,
    ROWS: ROWS,
    PHYSICS: P,
    isSolidChar: isSolidChar,
    defaultSave: defaultSave,
    loadSave: loadSave,
    writeSave: writeSave,
    recordLevelClear: recordLevelClear,
    countRescued: countRescued,
    createGameState: createGameState,
    startingLives: startingLives,
    startingPower: startingPower,
    captureRun: captureRun,
    resetRunSave: resetRunSave,
    heartsLabel: heartsLabel,
    createMatch: createMatch,
    resetMatch: resetMatch,
    otherPlayerIndex: otherPlayerIndex,
    snapshotPlayerFromState: snapshotPlayerFromState,
    runOptsFromPlayer: runOptsFromPlayer,
    handleMatchDeath: handleMatchDeath,
    handleMatchWin: handleMatchWin,
    handleMatchAfterGameOver: handleMatchAfterGameOver,
    handleMatchAfterCampaign: handleMatchAfterCampaign,
    step: step,
    hitBlock: hitBlock,
    hurtPlayer: hurtPlayer,
    loseLife: loseLife,
    triggerBridgeDrop: triggerBridgeDrop,
    setPlayerPower: setPlayerPower,
    activeGrid: activeGrid,
    nearBonusPipe: nearBonusPipe
  };
});
