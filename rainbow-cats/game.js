/* Rainbow Cats 3D
   Miriam's rules:
   - Level 1 has 9 mystery boxes. Each next level adds 3 boxes.
   - Every box hides a rainbow cat, a rainbow, or nothing.
   - Every board has at least 5 cats. Finding 5 cats wins the level.
   - A new cat is +5. The winning tap also awards a +5 bonus.
   - Tapping a box again does not score again (tapping a found cat makes it do a happy hop!).
   - A rainbow opens a Brain Break, then the same board continues.
   - An empty box costs one cat-food can. Each level starts with 5.
   - Losing all 5 cans ends the level. After the Brain Break, go back one level (never below 1).
   - A Brain Break also runs at the end of every win and loss.
*/
(function (root) {
  "use strict";

  var CAT_GOAL = 5;
  var START_CANS = 5;
  var SAVE_KEY = "miriam-rainbow-cats";
  var RAINBOW_DELAY = 650;
  var WIN_END_DELAY = 1150;
  var LOSE_END_DELAY = 950;

  var CAT_COLORS = [
    { name: "red", hex: "#ff4d4d" },
    { name: "orange", hex: "#ff9a1f" },
    { name: "yellow", hex: "#ffd60a" },
    { name: "green", hex: "#2ec45a" },
    { name: "blue", hex: "#2f8cff" },
    { name: "indigo", hex: "#5a4cff" },
    { name: "violet", hex: "#b14cff" }
  ];

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, random) {
    var arr = list.slice();
    var i;
    for (i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function clampLevel(level) {
    var n = Math.round(Number(level));
    if (!isFinite(n) || n < 1) return 1;
    return n;
  }

  function clampScore(score) {
    var n = Math.round(Number(score));
    if (!isFinite(n) || n < 0) return 0;
    return n;
  }

  function squareCount(level) {
    return 9 + (clampLevel(level) - 1) * 3;
  }

  function countsFor(level) {
    var total = squareCount(level);
    var cats = total >= CAT_GOAL ? CAT_GOAL : total;
    var rainbows = clampLevel(level) >= 4 ? 2 : 1;
    var space = total - cats;
    if (rainbows > space) rainbows = space;
    if (space >= 2 && rainbows > space - 1) rainbows = space - 1;
    if (rainbows < 0) rainbows = 0;
    return {
      total: total,
      cats: cats,
      rainbows: rainbows,
      empties: total - cats - rainbows
    };
  }

  function makeBoard(level, random) {
    var counts = countsFor(level);
    var colors = shuffle(CAT_COLORS, random);
    var tiles = [];
    var i;

    for (i = 0; i < counts.cats; i++) {
      tiles.push({
        kind: "cat",
        colorName: colors[i % colors.length].name,
        color: colors[i % colors.length].hex,
        revealed: false,
        scored: false
      });
    }
    for (i = 0; i < counts.rainbows; i++) {
      tiles.push({ kind: "rainbow", revealed: false, scored: false });
    }
    for (i = 0; i < counts.empties; i++) {
      tiles.push({ kind: "empty", revealed: false, scored: false });
    }

    var cats = 0;
    for (i = 0; i < tiles.length; i++) {
      if (tiles[i].kind === "cat") cats += 1;
    }
    i = 0;
    while (cats < CAT_GOAL && i < tiles.length) {
      if (tiles[i].kind !== "cat") {
        tiles[i] = {
          kind: "cat",
          colorName: colors[cats % colors.length].name,
          color: colors[cats % colors.length].hex,
          revealed: false,
          scored: false
        };
        cats += 1;
      }
      i += 1;
    }

    return shuffle(tiles, random);
  }

  function createGame(options) {
    options = options || {};
    var random = options.random || Math.random;
    var level = clampLevel(options.level);
    var score = clampScore(options.score);
    var board = [];
    var foundColors = [];
    var cans = START_CANS;
    var catsFound = 0;
    var phase = "play";
    var tone = "info";
    var message = "Tap a magic box to find all 5 cats!";

    function begin() {
      cans = START_CANS;
      catsFound = 0;
      foundColors = [];
      phase = "play";
      tone = "info";
      board = makeBoard(level, random);
      message = "Tap a magic box to find all 5 cats!";
    }

    function copyTile(tile) {
      return {
        kind: tile.revealed ? tile.kind : "hidden",
        revealed: !!tile.revealed,
        color: tile.revealed && tile.kind === "cat" ? tile.color : "",
        colorName: tile.revealed && tile.kind === "cat" ? tile.colorName : ""
      };
    }

    function getState() {
      var tiles = [];
      var i;
      for (i = 0; i < board.length; i++) tiles.push(copyTile(board[i]));
      return {
        level: level,
        score: score,
        cans: cans,
        catsFound: catsFound,
        catGoal: CAT_GOAL,
        foundColors: foundColors.slice(),
        phase: phase,
        tone: tone,
        message: message,
        tiles: tiles
      };
    }

    function peek() {
      var kinds = [];
      var i;
      for (i = 0; i < board.length; i++) kinds.push(board[i].kind);
      return kinds;
    }

    function tap(index) {
      if (phase !== "play") return { type: "locked" };
      index = Number(index);
      if (!isFinite(index) || index < 0 || index >= board.length) return { type: "locked" };
      var tile = board[index];
      if (tile.revealed) {
        tone = "info";
        if (tile.kind === "cat") message = "Purr! You already found that cat!";
        else if (tile.kind === "rainbow") message = "You already found that rainbow!";
        else message = "That box is already open.";
        return { type: "again", kind: tile.kind };
      }

      tile.revealed = true;

      if (tile.kind === "cat") {
        if (!tile.scored) {
          tile.scored = true;
          score += 5;
          catsFound += 1;
          foundColors.push(tile.color);
        }
        if (catsFound >= CAT_GOAL) {
          score += 5;
          phase = "win";
          tone = "win";
          message = "All 5 rainbow cats! +5 and a +5 bonus!";
          return { type: "win", level: level, color: tile.color };
        }
        tone = "cat";
        var article = /^[aeiou]/i.test(tile.colorName) ? "an " : "a ";
        message = "Yay! " + article.charAt(0).toUpperCase() + article.slice(1) + tile.colorName + " rainbow cat! +5";
        return { type: "cat", level: level, color: tile.color };
      }

      if (tile.kind === "rainbow") {
        phase = "rainbow";
        tone = "rainbow";
        message = "A magical rainbow! Brain break, then back to the cats!";
        return { type: "rainbow", level: level };
      }

      cans -= 1;
      if (cans <= 0) {
        cans = 0;
        phase = "lose";
        tone = "lose";
        message = "Oh no! The cat food is all gone.";
        return { type: "lose", level: level };
      }
      tone = "empty";
      message = "Empty box! 1 cat food can gone.";
      return { type: "empty", level: level };
    }

    function resume() {
      if (phase !== "rainbow") return getState();
      phase = "play";
      tone = "info";
      message = "Back to the cats! Find the rest.";
      return getState();
    }

    function advance() {
      level += 1;
      begin();
      message = "Level " + level + "! Find all 5 rainbow cats!";
      return getState();
    }

    function retreat() {
      var failed = level;
      if (level > 1) level -= 1;
      begin();
      if (failed <= 1) message = "Level 1 again! Find all 5 rainbow cats!";
      else message = "Back to Level " + level + "! Find all 5 rainbow cats!";
      return getState();
    }

    begin();

    return {
      tap: tap,
      resume: resume,
      advance: advance,
      retreat: retreat,
      getState: getState,
      peek: peek
    };
  }

  var api = {
    CAT_GOAL: CAT_GOAL,
    START_CANS: START_CANS,
    squareCount: squareCount,
    countsFor: countsFor,
    makeBoard: makeBoard,
    createGame: createGame,
    mulberry32: mulberry32
  };

  /* ---------- HUD Rendering ---------- */
  function catSlotSvg(fillColor, filled) {
    var fill = filled ? fillColor : "#ede4f8";
    var stroke = filled ? "#3a1d5c" : "#a895c4";
    return (
      '<svg viewBox="0 0 40 40" class="cat-slot-svg" aria-hidden="true">' +
        '<polygon points="7,18 11,6 18,15" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<polygon points="33,18 29,6 22,15" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<circle cx="20" cy="23" r="13" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.6"/>' +
        (filled
          ? '<circle cx="15.5" cy="21.5" r="2.2" fill="#3a1d5c"/>' +
            '<circle cx="24.5" cy="21.5" r="2.2" fill="#3a1d5c"/>' +
            '<circle cx="14.8" cy="20.8" r="0.8" fill="#ffffff"/>' +
            '<circle cx="23.8" cy="20.8" r="0.8" fill="#ffffff"/>' +
            '<polygon points="20,25.2 18,23.2 22,23.2" fill="#ff4d88"/>' +
            '<path d="M17.2 27.6 Q20 30.2 22.8 27.6" fill="none" stroke="#3a1d5c" stroke-width="2" stroke-linecap="round"/>'
          : '<circle cx="15.5" cy="22" r="1.5" fill="#b4a2ce"/>' +
            '<circle cx="24.5" cy="22" r="1.5" fill="#b4a2ce"/>') +
      "</svg>"
    );
  }

  function renderCans(cans) {
    var row = document.getElementById("cans");
    var left = document.getElementById("cans-left");
    if (left) left.textContent = String(cans);
    if (!row) return;
    row.innerHTML = "";
    row.setAttribute("aria-label", cans + " of " + START_CANS + " cat food cans left");
    var i;
    for (i = 0; i < START_CANS; i++) {
      var can = document.createElement("span");
      can.className = "can" + (i < cans ? " full" : " gone");
      can.setAttribute("aria-hidden", "true");
      row.appendChild(can);
    }
  }

  function renderCatSlots(foundColors, goal) {
    var slots = document.getElementById("cat-slots");
    var foundEl = document.getElementById("found");
    var count = foundColors ? foundColors.length : 0;
    if (foundEl) foundEl.textContent = count + " / " + goal;
    if (!slots) return;
    slots.setAttribute("aria-label", count + " of " + goal + " rainbow cats found");
    var html = "";
    var i;
    for (i = 0; i < goal; i++) {
      var filled = i < count;
      html += '<span class="cat-slot' + (filled ? " filled" : "") + '">' + catSlotSvg(foundColors[i] || "", filled) + "</span>";
    }
    slots.innerHTML = html;
  }

  var lastRenderedScore = -1;

  function renderHud(state, world) {
    var scoreEl = document.getElementById("score");
    var levelEl = document.getElementById("level");
    var worldBadge = document.getElementById("world-emoji");
    var messageEl = document.getElementById("message");

    if (scoreEl) {
      scoreEl.textContent = String(state.score);
      if (lastRenderedScore >= 0 && state.score > lastRenderedScore) {
        scoreEl.classList.remove("bump");
        void scoreEl.offsetWidth;
        scoreEl.classList.add("bump");
      }
      lastRenderedScore = state.score;
    }
    if (levelEl) levelEl.textContent = String(state.level);
    if (worldBadge && world && world.getThemeInfo) {
      var theme = world.getThemeInfo();
      worldBadge.textContent = theme.emoji;
      worldBadge.title = theme.name;
    }
    renderCatSlots(state.foundColors || [], state.catGoal);
    renderCans(state.cans);

    if (messageEl) {
      messageEl.textContent = state.message;
      messageEl.className = "message " + (state.tone || "info");
    }
  }

  function loadProgress() {
    try {
      var data = JSON.parse(window.localStorage.getItem(SAVE_KEY) || "null");
      if (!data || typeof data !== "object") return { level: 1, score: 0 };
      return { level: data.level, score: data.score };
    } catch (err) {
      return { level: 1, score: 0 };
    }
  }

  function saveProgress(state) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({
        level: state.level,
        score: state.score
      }));
    } catch (err) {
      /* Private mode can block storage. The game still plays. */
    }
  }

  function randomFromPage() {
    var match = /[?&]seed=(\d+)/.exec(window.location.search || "");
    if (match) return mulberry32(Number(match[1]));
    return Math.random;
  }

  function levelEnd(won, level) {
    var breaks = root.JoyceBrainBreaks;
    if (!breaks || typeof breaks.levelEnd !== "function") {
      return Promise.resolve();
    }
    return breaks.levelEnd({ won: !!won, level: level });
  }

  function mountGame() {
    var stage = document.getElementById("stage");
    if (!stage || stage.getAttribute("data-ready") === "yes") return;
    stage.setAttribute("data-ready", "yes");

    var saved = loadProgress();
    var game = createGame({
      level: saved.level,
      score: saved.score,
      random: randomFromPage()
    });
    if (/[?&]seed=\d+/.test(window.location.search || "")) {
      root.__rainbowCatsTest = game;
    }

    var audio = root.RainbowCatsAudio;
    var ticket = 0;
    var world = null;

    function afterBreak(next, rebuildBoard) {
      if (world) world.setPaused(false);
      var state = next();
      saveProgress(state);
      if (world) {
        if (rebuildBoard) world.buildBoard(state);
        else world.syncState(state, -1);
      }
      renderHud(state, world);
    }

    function openBreak(won, level, delay, next, rebuildBoard) {
      var mine = ++ticket;
      window.setTimeout(function () {
        if (mine !== ticket) return;
        if (world) world.setPaused(true);
        levelEnd(won, level).then(function () {
          if (mine !== ticket) return;
          afterBreak(next, rebuildBoard);
        }, function () {
          if (mine !== ticket) return;
          afterBreak(next, rebuildBoard);
        });
      }, delay);
    }

    function handleTileTap(index) {
      if (audio) audio.unlock();
      var result = game.tap(index);
      var state = game.getState();

      if (result.type === "locked") return;

      if (result.type === "again") {
        renderHud(state, world);
        if (world) world.bounceSpot(index);
        if (result.kind === "cat" && audio) audio.playPurr();
        return;
      }

      if (world) world.syncState(state, index);
      renderHud(state, world);

      if (result.type === "cat") {
        saveProgress(state);
        if (audio) audio.playCat(state.catsFound);
        return;
      }
      if (result.type === "empty") {
        saveProgress(state);
        if (audio) audio.playEmpty();
        return;
      }
      if (result.type === "rainbow") {
        if (audio) audio.playRainbow();
        openBreak(true, result.level, RAINBOW_DELAY, function () {
          return game.resume();
        }, false);
        return;
      }
      if (result.type === "win") {
        saveProgress(state);
        if (audio) audio.playWin();
        openBreak(true, result.level, WIN_END_DELAY, function () {
          return game.advance();
        }, true);
        return;
      }
      if (result.type === "lose") {
        saveProgress(state);
        if (audio) audio.playLose();
        openBreak(false, result.level, LOSE_END_DELAY, function () {
          return game.retreat();
        }, true);
      }
    }

    try {
      world = root.RainbowCats3D.create({
        container: stage,
        onTapTile: handleTileTap
      });
      world.buildBoard(game.getState());
      root.__rainbowCats3D = {
        world: world,
        game: game,
        tap: handleTileTap
      };
    } catch (err) {
      /* Friendly fallback message if WebGL is somehow disabled */
      stage.innerHTML = '<div class="rc-fallback"><p>Oops! 3D graphics could not start on this browser.</p></div>';
    }

    renderHud(game.getState(), world);

    /* Sound toggle button */
    var soundBtn = document.getElementById("btn-sound");
    function paintSoundBtn() {
      if (!soundBtn || !audio) return;
      var muted = audio.isMuted();
      soundBtn.textContent = muted ? "🔇" : "🔊";
      soundBtn.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
      soundBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    }
    paintSoundBtn();
    if (soundBtn && audio) {
      soundBtn.addEventListener("click", function () {
        audio.toggleMuted();
        paintSoundBtn();
      });
    }

    /* Reset camera button */
    var resetBtn = document.getElementById("btn-reset-view");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (audio) audio.playPop();
        if (world) world.resetCamera();
      });
    }

    /* Re-frame once fonts and kid-switcher finish mounting */
    window.setTimeout(function () {
      if (world) world.resize();
    }, 180);
  }

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RainbowCats = api;

  if (root.document) {
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", mountGame);
    } else {
      mountGame();
    }
  }
})(typeof window !== "undefined" ? window : global);
