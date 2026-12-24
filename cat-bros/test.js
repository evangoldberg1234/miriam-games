/* Automated tests for Super Cat Bros (32 levels, physics, win/loss, saves, arcade wiring).
   Run: node cat-bros/test.js */
"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

var Levels = require("./levels.js");
var Engine = require("./engine.js");

var root = path.join(__dirname, "..");

/* ---------- 1. Verify all 32 levels (1-1 through 8-4) ---------- */
var all = Levels.getLevels();
assert.strictEqual(all.length, 32, "Expected 32 levels");
assert.strictEqual(Levels.WORLDS.length, 8, "Expected 8 worlds");

var seenCodes = {};
var maxJumpHeightTiles = (Levels.PHYSICS.jumpVel * Levels.PHYSICS.jumpVel) / (2 * Levels.PHYSICS.gravity) / Levels.TILE;
assert.ok(maxJumpHeightTiles >= 3.5, "Jump height should clear at least 3.5 tiles (got " + maxJumpHeightTiles.toFixed(2) + ")");

for (var w = 0; w < 8; w++) {
  for (var s = 0; s < 4; s++) {
    var idx = w * 4 + s;
    var lv = all[idx];
    var expectedCode = (w + 1) + "-" + (s + 1);
    assert.strictEqual(lv.index, idx, expectedCode + " index");
    assert.strictEqual(lv.code, expectedCode, "expected code " + expectedCode);
    assert.strictEqual(lv.world, w + 1, expectedCode + " world");
    assert.strictEqual(lv.stage, s + 1, expectedCode + " stage");
    assert.ok(!seenCodes[lv.code], "duplicate code " + lv.code);
    seenCodes[lv.code] = true;
    assert.ok(lv.name && lv.name.length > 2, expectedCode + " name");
    assert.ok(lv.palette && lv.palette.skyTop && lv.palette.groundTop, expectedCode + " palette");
    assert.ok(lv.rescueCat && lv.rescueCat.name, expectedCode + " rescueCat");

    /* Grid dimensions */
    assert.strictEqual(lv.grid.length, Levels.ROWS, expectedCode + " rows");
    assert.ok(lv.width >= 90, expectedCode + " width >= 90 (got " + lv.width + ")");
    for (var r = 0; r < Levels.ROWS; r++) {
      assert.strictEqual(lv.grid[r].length, lv.width, expectedCode + " row " + r + " width");
    }

    /* Spawn point stands in empty space over solid ground */
    var spawnCol = Math.floor(lv.spawnX / Levels.TILE);
    var spawnRow = Math.floor((lv.spawnY - 4) / Levels.TILE);
    assert.ok(spawnCol >= 1 && spawnCol < 8, expectedCode + " spawnCol");
    assert.strictEqual(lv.grid[spawnRow][spawnCol], ".", expectedCode + " spawn tile should be empty");
    var hasFloorUnderSpawn = false;
    for (var fr = spawnRow + 1; fr < Levels.ROWS; fr++) {
      if (Engine.isSolidChar(lv.grid[fr][spawnCol])) { hasFloorUnderSpawn = true; break; }
    }
    assert.ok(hasFloorUnderSpawn, expectedCode + " has solid ground under spawn");

    /* Treats & enemies present */
    assert.ok(lv.treats.length >= 15, expectedCode + " has treats (" + lv.treats.length + ")");
    assert.ok(lv.enemies.length >= 2, expectedCode + " has enemies (" + lv.enemies.length + ")");
    assert.ok(lv.kittens.length >= 3, expectedCode + " has 3 collectible kittens");
    assert.ok(lv.checkpoints.length >= 1, expectedCode + " has checkpoint");

    /* Validate goals */
    if (s < 3) {
      assert.ok(lv.flagX != null && lv.flagX > 40 && lv.flagX < lv.width - 3, expectedCode + " flagpole valid");
      assert.ok(lv.castleX != null && lv.castleX > lv.flagX, expectedCode + " castle after flagpole");
    } else {
      assert.ok(lv.boss && lv.boss.hp >= 3, expectedCode + " castle boss exists");
      assert.ok(lv.axe && lv.grid[lv.axe.y][lv.axe.x] === "A", expectedCode + " axe tile placed");
      assert.ok(lv.bridge && lv.bridge.endX > lv.bridge.startX, expectedCode + " boss bridge exists");
      assert.ok(lv.rescueX > lv.axe.x * Levels.TILE, expectedCode + " rescue cat past axe");
    }

    /* Bonus room validation when present */
    if (lv.bonusRoom) {
      var br = lv.bonusRoom;
      assert.ok(br.treats.length >= 15, expectedCode + " bonus room treats");
      assert.strictEqual(lv.grid[br.entryPipeY][br.entryPipeX], "L", expectedCode + " bonus entry pipe");
    }

    /* State instantiates & steps cleanly */
    var st = Engine.createGameState(idx);
    for (var step = 0; step < 30; step++) {
      Engine.step(st, { right: true }, 1 / 60);
    }
    assert.strictEqual(st.phase, "playing", expectedCode + " still playing after 30 frames");

    /* Reachability check: no unassisted solid/bouncy gap wider than 4 tiles */
    var gapRun = 0;
    for (var col = 0; col < lv.width; col++) {
      var hasSurface = false;
      for (var rr = 3; rr < Levels.ROWS - 1; rr++) {
        var ch = lv.grid[rr][col];
        if (Engine.isSolidChar(ch) || ch === "~") { hasSurface = true; break; }
      }
      if (!hasSurface && lv.movingPlatforms.some(function (mp) {
        var minC = Math.floor((mp.x - (mp.axis === "x" ? mp.range : 0)) / Levels.TILE) - 2;
        var maxC = Math.ceil((mp.x + mp.w + (mp.axis === "x" ? mp.range : 0)) / Levels.TILE) + 2;
        return col >= minC && col <= maxC;
      })) {
        hasSurface = true;
      }
      if (hasSurface) {
        gapRun = 0;
      } else {
        gapRun++;
        assert.ok(gapRun <= 4, expectedCode + " has unassisted gap of " + gapRun + " tiles ending at col " + col);
      }
    }
  }
}

assert.strictEqual(Levels.getLevelByCode("8-4").rescueCat.queen, true, "8-4 rescues Rainbow Cat Queen");

/* ---------- 2. Physics, Jumping, Block Hits, Power-ups & Yarn ---------- */
var state = Engine.createGameState(0);
assert.strictEqual(state.player.power, "small");
var startY = state.player.y;
for (var sf = 0; sf < 30; sf++) Engine.step(state, {}, 1 / 60); // settle onto ground
var groundY = state.player.y;
assert.ok(groundY >= startY - 2, "settled on ground");
assert.strictEqual(state.player.onGround, true);

/* Jump arc */
var minY = groundY;
for (var j = 0; j < 40; j++) {
  Engine.step(state, { jump: j < 20 }, 1 / 60);
  if (state.player.y < minY) minY = state.player.y;
}
assert.ok(groundY - minY > 90, "jump lifts cat > 90px (got " + Math.round(groundY - minY) + "px)");

/* Hit ? treat block at (11, 8) in 1-1 */
var prevTreats = state.treats;
Engine.hitBlock(state, 11, 8);
assert.strictEqual(state.treats, prevTreats + 1, "treat block gives a fish treat");
assert.strictEqual(state.grid[8][11], "U", "used block becomes U");

/* Power-up progression: small -> big -> yarn -> throw yarn ball */
Engine.hitBlock(state, 16, 8); // P block spawns catnip
assert.strictEqual(state.items.length, 1);
assert.strictEqual(state.items[0].kind, "catnip");
state.items[0].rise = 0;
state.items[0].x = state.player.x;
state.items[0].y = state.player.y;
Engine.step(state, {}, 1 / 60);
assert.strictEqual(state.player.power, "big", "catnip grows player to big");

/* Second P block gives yarn */
Engine.hitBlock(state, 51, 8);
var yarnItem = state.items[state.items.length - 1];
assert.strictEqual(yarnItem.kind, "yarn", "big cat gets yarn power-up");
yarnItem.rise = 0;
yarnItem.x = state.player.x;
yarnItem.y = state.player.y;
Engine.step(state, {}, 1 / 60);
assert.strictEqual(state.player.power, "yarn", "yarn upgrades player to yarn");

/* Throw yarn ball */
state.yarnHeldPrev = false;
Engine.step(state, { yarn: true }, 1 / 60);
assert.ok(state.projectiles.length >= 1 && state.projectiles[0].kind === "yarn", "yarn ball projectile spawned");

/* Taking a hit shrinks instead of killing */
state.player.invuln = 0;
var livesBefore = state.lives;
Engine.hurtPlayer(state, state.player.x + 20);
assert.strictEqual(state.player.power, "small", "hit shrinks back to small");
assert.strictEqual(state.lives, livesBefore, "no life lost when shrinking");

/* Stomp enemy */
var mouse = state.enemies[0];
mouse.alive = true;
mouse.squished = 0;
state.player.x = mouse.x;
state.player.y = mouse.y - state.player.h - 2;
state.player.vy = 200;
var scoreBefore = state.score;
Engine.step(state, {}, 1 / 60);
assert.ok(mouse.squished > 0 || !mouse.alive, "stomped mouse is squished");
assert.ok(state.score > scoreBefore, "stomping awards points");

/* ---------- 3. Bonus Pipe Room ---------- */
var brState = Engine.createGameState(0);
var br = brState.bonusRoom;
assert.ok(br, "1-1 has bonus room");
brState.player.x = (br.entryPipeX + 0.5) * Levels.TILE;
brState.player.y = br.entryPipeY * Levels.TILE - brState.player.h;
brState.player.onGround = true;
Engine.step(brState, { down: true }, 1 / 60);
assert.strictEqual(brState.inBonus, true, "entered bonus pipe room");
/* Exit back out */
brState.player.x = (br.exitPipeX + 0.5) * Levels.TILE;
brState.player.y = br.exitPipeY * Levels.TILE - brState.player.h;
Engine.step(brState, { right: true }, 1 / 60);
assert.strictEqual(brState.inBonus, false, "exited bonus pipe room");

/* ---------- 4. Win (Flagpole) & Boss Win (8-4) & Loss Callbacks ---------- */
var wonPayload = null;
var winState = Engine.createGameState(0, {
  onWin: function (res) { wonPayload = res; }
});
winState.player.x = winState.level.flagX * Levels.TILE;
winState.player.y = 6 * Levels.TILE;
for (var wf = 0; wf < 220 && !wonPayload; wf++) {
  Engine.step(winState, {}, 1 / 60);
}
assert.ok(wonPayload && wonPayload.code === "1-1", "1-1 flagpole win callback fires");

var queenPayload = null;
var bossState = Engine.createGameState(31, {
  onWin: function (res) { queenPayload = res; }
});
Engine.triggerBridgeDrop(bossState, false);
for (var bf = 0; bf < 260 && !queenPayload; bf++) {
  Engine.step(bossState, {}, 1 / 60);
}
assert.ok(queenPayload && queenPayload.code === "8-4", "8-4 boss win callback fires");
assert.strictEqual(queenPayload.rescueCat.queen, true, "8-4 rescues Rainbow Cat Queen");

var lostPayload = null;
var loseState = Engine.createGameState(0, {
  lives: 1,
  onLose: function (res) { lostPayload = res; }
});
Engine.loseLife(loseState);
for (var lf = 0; lf < 120 && !lostPayload; lf++) {
  Engine.step(loseState, {}, 1 / 60);
}
assert.ok(lostPayload && lostPayload.code === "1-1", "loss callback fires");

/* ---------- 5. Save Store Persistence ---------- */
var mem = {};
var mockStorage = {
  getItem: function (k) { return mem[k] || null; },
  setItem: function (k, v) { mem[k] = String(v); }
};
var save = Engine.loadSave(mockStorage);
assert.strictEqual(save.unlocked, 0);
Engine.recordLevelClear(save, { index: 0, code: "1-1", score: 2500, treats: 18, kittens: 3 }, mockStorage);
var reloaded = Engine.loadSave(mockStorage);
assert.strictEqual(reloaded.unlocked, 1, "unlocked advances to 1-2");
assert.strictEqual(reloaded.catsRescued, 1, "1 cat rescued");
assert.strictEqual(reloaded.totalTreats, 18, "treats persisted");
assert.strictEqual(reloaded.completed["1-1"].bestScore, 2500, "bestScore persisted");

/* ---------- 6. Arcade Wiring & Hard Constraints ---------- */
var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var gameJs = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");
var gamesJs = fs.readFileSync(path.join(root, "games.js"), "utf8");

assert.ok(gamesJs.indexOf('href: "cat-bros/index.html"') !== -1, "registered in games.js");
assert.ok(gamesJs.indexOf("Super Cat Bros") !== -1, "Super Cat Bros title in games.js");
assert.ok(html.indexOf('href="../index.html"') !== -1, "back-to-arcade link");
assert.ok(html.indexOf("../settings.js") !== -1, "loads settings.js");
assert.ok(html.indexOf("../brain-break/brain-break.js") !== -1, "loads brain-break.js");
assert.ok(html.indexOf("../brain-break/brain-break.css") !== -1, "loads brain-break.css");
assert.ok(html.indexOf("../stars/stars.js") !== -1, "loads stars.js");
assert.ok(html.indexOf("../js/kid-switch.js") !== -1, "loads kid-switch.js");
assert.ok(html.indexOf("http://") === -1 && html.indexOf("https://") === -1, "no external runtime CDN URLs");
assert.ok(gameJs.indexOf("triggerBrainBreak(true,") !== -1, "Brain Break on win");
assert.ok(gameJs.indexOf("triggerBrainBreak(false,") !== -1, "Brain Break on loss");
assert.ok(gameJs.indexOf("JoyceBrainBreaks") !== -1, "calls JoyceBrainBreaks");

console.log("Super Cat Bros tests passed! (32/32 levels valid, physics/powerups/bonus/win/boss/loss/save/arcade wiring OK)");
