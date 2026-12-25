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

/* ---------- 4b. Classic lives, carry-over, and Game Over reset ---------- */
assert.strictEqual(typeof Engine.startingLives, "function", "engine exports startingLives");
assert.strictEqual(typeof Engine.captureRun, "function", "engine exports captureRun");
assert.strictEqual(typeof Engine.resetRunSave, "function", "engine exports resetRunSave");
assert.strictEqual(Engine.startingLives(false), 3, "normal run starts with 3 lives");
assert.strictEqual(Engine.startingLives(true), 5, "Kid Mode starts with 5 lives");
assert.strictEqual(Engine.createGameState(0).lives, 3, "fresh 1-1 initializes 3 lives");
assert.strictEqual(Engine.createGameState(0, { kidMode: true }).lives, 5, "Kid Mode 1-1 initializes 5 lives");
assert.strictEqual(Engine.createGameState(4).lives, 3, "starting a later level without carry still uses starting lives");

var carryState = Engine.createGameState(0);
assert.strictEqual(carryState.lives, 3, "run begins at full lives");
carryState.lives += 1; /* 1-Up Golden Fish */
carryState.score = 1800;
carryState.player.power = "yarn";
var carried = Engine.captureRun(carryState);
assert.strictEqual(carried.lives, 4, "1-Up lives are captured for the next level");
assert.strictEqual(carried.score, 1800, "score is captured for the next level");
assert.strictEqual(carried.power, "yarn", "power-up state is captured for the next level");
var nextLevel = Engine.createGameState(1, {
  lives: carried.lives,
  score: carried.score,
  power: carried.power
});
assert.strictEqual(nextLevel.code, "1-2", "win advances to the next stage");
assert.strictEqual(nextLevel.lives, 4, "remaining lives including 1-Ups carry into the next level");
assert.strictEqual(nextLevel.score, 1800, "score carries into the next level");
assert.strictEqual(nextLevel.player.power, "yarn", "power-up carries into the next level");

var midLosePayload = null;
var midLife = Engine.createGameState(0, {
  lives: 3,
  onLose: function (res) { midLosePayload = res; }
});
Engine.loseLife(midLife);
assert.strictEqual(midLife.lives, 2, "losing a life while lives remain decrements lives");
assert.strictEqual(midLife.phase, "playing", "losing a spare life respawns instead of ending the run");
assert.strictEqual(midLosePayload, null, "losing a spare life does not trigger Game Over");
for (var ml = 0; ml < 30; ml++) Engine.step(midLife, {}, 1 / 60);
assert.strictEqual(midLosePayload, null, "spare-life respawn still does not fire onLose");
assert.strictEqual(midLife.lives, 2, "HUD lives stay decremented after respawn");

var gameOverPayload = null;
var gameOverState = Engine.createGameState(1, {
  lives: 1,
  score: 2400,
  onLose: function (res) { gameOverPayload = res; }
});
gameOverState.treats = 7;
Engine.loseLife(gameOverState);
assert.strictEqual(gameOverState.lives, 0, "last life drops HUD lives to 0");
for (var gof = 0; gof < 120 && !gameOverPayload; gof++) {
  Engine.step(gameOverState, {}, 1 / 60);
}
assert.ok(gameOverPayload && gameOverPayload.code === "1-2", "losing the last life triggers onLose Game Over");
assert.strictEqual(gameOverState.lives, 0, "Game Over keeps lives at 0 until the Brain Break reset");

var runSave = Engine.defaultSave();
runSave.lastLevel = 5;
runSave.unlocked = 5;
runSave.totalTreats = 40;
runSave.completed["1-1"] = { bestScore: 2500, treats: 18, kittens: 3, rescued: true, clears: 1 };
Engine.resetRunSave(runSave);
assert.strictEqual(runSave.lastLevel, 0, "Game Over resets continue point to World 1-1");
assert.strictEqual(runSave.unlocked, 5, "Game Over keeps unlocked map progress");
assert.strictEqual(runSave.totalTreats, 40, "Game Over keeps lifetime treat stats");
assert.strictEqual(runSave.completed["1-1"].bestScore, 2500, "Game Over keeps bestScore");
var freshRun = Engine.createGameState(runSave.lastLevel);
assert.strictEqual(freshRun.levelIndex, 0, "after Game Over the run restarts at 1-1");
assert.strictEqual(freshRun.code, "1-1", "reset run HUD level is 1-1");
assert.strictEqual(freshRun.lives, 3, "after Game Over lives re-initialize to 3");
assert.strictEqual(freshRun.score, 0, "after Game Over score resets to 0");
assert.strictEqual(freshRun.treats, 0, "after Game Over treats reset to 0");
assert.strictEqual(freshRun.player.power, "small", "after Game Over power resets to small");
var kidFresh = Engine.createGameState(0, { kidMode: true });
assert.strictEqual(kidFresh.lives, 5, "Kid Mode Game Over reset restores 5 lives");
assert.strictEqual(kidFresh.player.power, "big", "Kid Mode Game Over reset restores big power");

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
assert.ok(gameJs.indexOf("GAME OVER") !== -1, "Game Over banner title is shown");
assert.ok(gameJs.indexOf("Finish your Brain Break to start fresh at 1-1!") !== -1, "Game Over banner tells the player to finish the Brain Break");
assert.ok(/startLevel\(\s*result\.index \+ 1,\s*Engine\.captureRun\(/.test(gameJs) || /startLevel\(\s*result\.index \+ 1,\s*carried/.test(gameJs), "cleared levels carry lives, score, and power into the next stage");
assert.ok(gameJs.indexOf("Engine.resetRunSave") !== -1, "Game Over resets the saved run");
assert.ok(/startLevel\(\s*0\s*\)/.test(gameJs), "after the Game Over Brain Break the run starts at 1-1");
assert.ok(html.indexOf('id="hud-lives"') !== -1, "lives HUD is present at the top");
assert.ok(html.indexOf("♥♥♥") !== -1, "lives HUD initializes with hearts");

/* ---------- 7. Touch controls, auto-sprint, and platformer feel ---------- */
var css = fs.readFileSync(path.join(__dirname, "game.css"), "utf8");

assert.ok(html.indexOf('id="move-pad"') !== -1 || html.indexOf("cb-move-pad") !== -1, "left/right movement pad exists");
assert.ok(html.indexOf('id="btn-pipe"') !== -1, "contextual PIPE button exists");
assert.ok(html.indexOf('id="btn-jump"') !== -1, "dedicated JUMP button exists");
assert.ok(html.indexOf('id="btn-yarn"') !== -1, "yarn button exists");
assert.ok(html.indexOf('data-act="down"') === -1 || html.indexOf('id="btn-pipe"') !== -1, "down is not a d-pad button between left and right");
assert.ok(!/dpad-zone[\s\S]*data-act="left"[\s\S]*data-act="down"[\s\S]*data-act="right"/.test(html), "Down is not wedged between Left and Right");
assert.ok(html.indexOf("PIPE") !== -1, "PIPE label is visible on the contextual button");

assert.ok(gameJs.indexOf("setPointerCapture") !== -1, "touch pointers are captured");
assert.ok(gameJs.indexOf("visibilitychange") !== -1, "clears stuck input when the page is hidden");
assert.ok(gameJs.indexOf("navigator.vibrate") !== -1, "optional haptic feedback on press");
assert.ok(gameJs.indexOf("input.run = input.yarn") === -1, "yarn is no longer forced to mean sprint");
assert.ok(!/pointermove[\s\S]{0,400}delete activePointers/.test(gameJs), "thumb drift must not drop movement input");
assert.ok(gameJs.indexOf("nearBonusPipe") !== -1 || gameJs.indexOf("canEnterBonus") !== -1, "PIPE button is driven by pipe proximity");

assert.ok(css.indexOf("cb-move-pad") !== -1, "movement pad styles exist");
assert.ok(/orientation:\s*portrait/.test(css) && /max-width:\s*600px/.test(css), "portrait phone control deck media query");
assert.ok(css.indexOf("cb-deck") !== -1 || css.indexOf("control-deck") !== -1 || /position:\s*relative/.test(css), "portrait layout can place controls below the canvas");

function settle(st) {
  for (var i = 0; i < 40; i++) Engine.step(st, {}, 1 / 60);
  assert.strictEqual(st.player.onGround, true, "player settled on ground");
}

/* Walk speed before auto-sprint kicks in */
var walkSt = Engine.createGameState(0);
settle(walkSt);
for (var wf2 = 0; wf2 < 10; wf2++) Engine.step(walkSt, { right: true }, 1 / 60);
assert.ok(Math.abs(walkSt.player.vx) <= Levels.PHYSICS.walkSpeed + 1, "short hold stays at walk speed (got " + walkSt.player.vx.toFixed(1) + ")");
assert.ok(Math.abs(walkSt.player.vx) > 80, "cat starts moving promptly");

/* Holding Left/Right for ~0.25s auto-sprints without a Run button */
var autoSt = Engine.createGameState(0);
settle(autoSt);
for (var af = 0; af < 28; af++) Engine.step(autoSt, { right: true }, 1 / 60);
assert.ok(Math.abs(autoSt.player.vx) > Levels.PHYSICS.walkSpeed + 20, "auto-sprint after holding Right (got " + autoSt.player.vx.toFixed(1) + ")");
assert.ok(Math.abs(autoSt.player.vx) <= Levels.PHYSICS.runSpeed + 1, "auto-sprint does not exceed run speed");

/* Keyboard Shift/X still sprints immediately */
var runSt = Engine.createGameState(0);
settle(runSt);
for (var rf = 0; rf < 12; rf++) Engine.step(runSt, { right: true, run: true }, 1 / 60);
assert.ok(Math.abs(runSt.player.vx) > Levels.PHYSICS.walkSpeed + 10, "explicit run reaches past walk speed quickly (got " + runSt.player.vx.toFixed(1) + ")");

/* Touch movement auto-sprints immediately when input.touch is set */
var touchSt = Engine.createGameState(0);
settle(touchSt);
for (var tf = 0; tf < 16; tf++) Engine.step(touchSt, { right: true, touch: true }, 1 / 60);
assert.ok(Math.abs(touchSt.player.vx) > Levels.PHYSICS.walkSpeed + 15, "touch movement auto-sprints (got " + touchSt.player.vx.toFixed(1) + ")");

/* Yarn throw is independent of sprint */
var yarnOnly = Engine.createGameState(0, { power: "yarn" });
settle(yarnOnly);
yarnOnly.player.power = "yarn";
yarnOnly.yarnHeldPrev = false;
Engine.step(yarnOnly, { run: true }, 1 / 60);
assert.strictEqual(yarnOnly.projectiles.length, 0, "holding run does not throw yarn");
yarnOnly.yarnHeldPrev = false;
Engine.step(yarnOnly, { yarn: true }, 1 / 60);
assert.ok(yarnOnly.projectiles.length >= 1, "yarn button throws a yarn ball");

/* Turnaround is snappy */
var turnSt = Engine.createGameState(0);
settle(turnSt);
for (var tr = 0; tr < 20; tr++) Engine.step(turnSt, { right: true, run: true }, 1 / 60);
assert.ok(turnSt.player.vx > 180, "built up rightward speed");
for (var tl = 0; tl < 8; tl++) Engine.step(turnSt, { left: true, run: true }, 1 / 60);
assert.ok(turnSt.player.vx < 40, "turning around reverses quickly (got " + turnSt.player.vx.toFixed(1) + ")");

/* Bonus pipe proximity helper for the contextual PIPE button */
assert.strictEqual(typeof Engine.nearBonusPipe, "function", "engine exports nearBonusPipe");
var pipeSt = Engine.createGameState(0);
settle(pipeSt);
assert.strictEqual(Engine.nearBonusPipe(pipeSt), false, "spawn is not on the bonus pipe");
var pbr = pipeSt.bonusRoom;
pipeSt.player.x = (pbr.entryPipeX + 0.5) * Levels.TILE;
pipeSt.player.y = pbr.entryPipeY * Levels.TILE - pipeSt.player.h;
pipeSt.player.onGround = true;
assert.strictEqual(Engine.nearBonusPipe(pipeSt), true, "standing on the bonus pipe shows PIPE");

/* Short hop vs full jump */
var hopSt = Engine.createGameState(0);
settle(hopSt);
var hopGround = hopSt.player.y;
var hopMin = hopGround;
Engine.step(hopSt, { jump: true }, 1 / 60);
for (var hf = 0; hf < 36; hf++) {
  Engine.step(hopSt, {}, 1 / 60);
  if (hopSt.player.y < hopMin) hopMin = hopSt.player.y;
}
var fullSt = Engine.createGameState(0);
settle(fullSt);
var fullGround = fullSt.player.y;
var fullMin = fullGround;
for (var ff = 0; ff < 28; ff++) {
  Engine.step(fullSt, { jump: true }, 1 / 60);
  if (fullSt.player.y < fullMin) fullMin = fullSt.player.y;
}
assert.ok(hopGround - hopMin > 28, "short hop still leaves the ground");
assert.ok(fullGround - fullMin > hopGround - hopMin + 24, "holding jump goes higher than a tap");

console.log("Super Cat Bros tests passed! (32/32 levels valid, physics/powerups/bonus/win/boss/loss/lives/game-over/save/arcade wiring/touch controls OK)");
