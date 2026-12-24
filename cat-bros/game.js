/* Super Cat Bros — Main browser controller.
   Wires canvas, multi-touch controls, keyboard, Web Audio, World/Level Map,
   localStorage progress, and mandatory end-of-level Brain Breaks. */
(function (root) {
  "use strict";

  var Levels = root.CatBrosLevels;
  var Engine = root.CatBrosEngine;
  var Renderer = root.CatBrosRenderer;
  var Audio = root.CatBrosAudio;

  var canvas = document.getElementById("game-canvas");
  var ctx = canvas ? canvas.getContext("2d") : null;
  var mapOverlay = document.getElementById("map-overlay");
  var pauseOverlay = document.getElementById("pause-overlay");
  var bannerEl = document.getElementById("end-banner");
  var touchControls = document.getElementById("touch-controls");

  var save = Engine.loadSave();
  var selectedWorld = Math.floor((save.lastLevel || 0) / 4);
  var mode = "map"; // map | playing | paused | ending | break
  var state = Engine.createGameState(save.lastLevel || 0, { kidMode: save.kidMode });
  var rafId = 0;
  var lastTime = 0;
  var cssW = 800;
  var cssH = 600;
  var activePointers = {};
  var keyState = {};
  var breakInFlight = false;

  function queryLevelIndex() {
    var m = /[?&]level=([1-8]-[1-4])/.exec(window.location.search || "");
    if (!m) return null;
    return Levels.getLevelByCode(m[1]).index;
  }

  /* ---------- Brain Break Contract ---------- */
  function triggerBrainBreak(won, levelNumber) {
    if (breakInFlight) return Promise.resolve();
    var breaks = root.JoyceBrainBreaks;
    if (!breaks || typeof breaks.levelEnd !== "function") {
      return Promise.resolve();
    }
    breakInFlight = true;
    mode = "break";
    if (touchControls) touchControls.hidden = true;
    return breaks.levelEnd({ won: !!won, level: levelNumber }).then(function () {
      breakInFlight = false;
    }, function () {
      breakInFlight = false;
    });
  }

  /* ---------- Input Handling (Multi-touch + Keyboard) ---------- */
  var input = { left: false, right: false, down: false, jump: false, run: false, yarn: false };

  function syncInput() {
    var pLeft = false, pRight = false, pDown = false, pJump = false, pYarn = false;
    Object.keys(activePointers).forEach(function (pid) {
      var act = activePointers[pid];
      if (act === "left") pLeft = true;
      else if (act === "right") pRight = true;
      else if (act === "down") pDown = true;
      else if (act === "jump") pJump = true;
      else if (act === "yarn") pYarn = true;
    });
    input.left = pLeft || !!(keyState.ArrowLeft || keyState.KeyA);
    input.right = pRight || !!(keyState.ArrowRight || keyState.KeyD);
    input.down = pDown || !!(keyState.ArrowDown || keyState.KeyS);
    input.jump = pJump || !!(keyState.Space || keyState.ArrowUp || keyState.KeyW || keyState.KeyZ);
    input.yarn = pYarn || !!(keyState.KeyX || keyState.KeyJ || keyState.ShiftLeft || keyState.ShiftRight);
    input.run = input.yarn || !!(keyState.ShiftLeft || keyState.ShiftRight);
  }

  function clearInputs() {
    activePointers = {};
    keyState = {};
    syncInput();
    var btns = document.querySelectorAll(".cb-btn.is-down");
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove("is-down");
  }

  function bindTouchButtons() {
    var dpad = document.getElementById("dpad-zone");
    var actionZone = document.getElementById("action-zone");

    function updateButtonVisuals() {
      var activeMap = {};
      Object.keys(activePointers).forEach(function (pid) {
        activeMap[activePointers[pid]] = true;
      });
      var btns = document.querySelectorAll("[data-act]");
      for (var i = 0; i < btns.length; i++) {
        var act = btns[i].getAttribute("data-act");
        btns[i].classList.toggle("is-down", !!activeMap[act]);
      }
    }

    function actionAtPoint(container, clientX, clientY) {
      var el = document.elementFromPoint(clientX, clientY);
      if (el && container.contains(el)) {
        var btn = el.closest("[data-act]");
        if (btn) return btn.getAttribute("data-act");
      }
      return null;
    }

    [dpad, actionZone].forEach(function (zone) {
      if (!zone) return;
      zone.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        if (mode !== "playing") return;
        ev.preventDefault();
        var act = actionAtPoint(zone, ev.clientX, ev.clientY);
        if (act) {
          activePointers[ev.pointerId] = act;
          try { zone.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
          syncInput();
          updateButtonVisuals();
        }
      });
      zone.addEventListener("pointermove", function (ev) {
        if (!(ev.pointerId in activePointers)) return;
        ev.preventDefault();
        var act = actionAtPoint(zone, ev.clientX, ev.clientY);
        if (act) activePointers[ev.pointerId] = act;
        else delete activePointers[ev.pointerId];
        syncInput();
        updateButtonVisuals();
      });
      function release(ev) {
        if (ev.pointerId in activePointers) {
          delete activePointers[ev.pointerId];
          syncInput();
          updateButtonVisuals();
        }
      }
      zone.addEventListener("pointerup", release);
      zone.addEventListener("pointercancel", release);
    });

    /* Prevent iOS long-press menu / bounce inside controls */
    if (touchControls) {
      touchControls.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    }
  }

  function bindKeyboard() {
    window.addEventListener("keydown", function (ev) {
      Audio.unlock();
      if (ev.code === "Escape" || ev.code === "KeyP") {
        if (mode === "playing") { setPaused(true); ev.preventDefault(); }
        else if (mode === "paused") { setPaused(false); ev.preventDefault(); }
        return;
      }
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].indexOf(ev.code) !== -1) {
        if (mode === "playing") ev.preventDefault();
      }
      keyState[ev.code] = true;
      syncInput();
    });
    window.addEventListener("keyup", function (ev) {
      delete keyState[ev.code];
      syncInput();
    });
    window.addEventListener("blur", clearInputs);
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    var lvlEl = document.getElementById("hud-level");
    var treatsEl = document.getElementById("hud-treats");
    var scoreEl = document.getElementById("hud-score");
    var catsEl = document.getElementById("hud-cats");
    var livesEl = document.getElementById("hud-lives");
    var powerEl = document.getElementById("hud-power");
    var yarnBtn = document.getElementById("btn-yarn");

    if (lvlEl) lvlEl.textContent = state.code;
    if (treatsEl) treatsEl.textContent = String(state.treats);
    if (scoreEl) scoreEl.textContent = String(state.score);
    if (catsEl) catsEl.textContent = state.kittensFound + "/3";
    if (livesEl) {
      var hearts = "";
      var shown = Math.min(5, Math.max(0, state.lives));
      for (var i = 0; i < shown; i++) hearts += "♥";
      if (state.lives > 5) hearts += "+" + (state.lives - 5);
      livesEl.textContent = hearts || "0";
    }
    if (powerEl) {
      var icon = state.player.starTimer > 0 ? "★"
        : state.player.power === "yarn" ? "🧶"
        : state.player.power === "big" ? "🐱" : "🐾";
      powerEl.textContent = icon;
    }
    if (yarnBtn) {
      yarnBtn.classList.toggle("is-glow", state.player.power === "yarn");
    }
  }

  /* ---------- Level Lifecycle ---------- */
  function handleSound(name, arg) {
    if (!Audio || typeof Audio[name] !== "function") return;
    Audio[name](arg);
  }

  function showEndBanner(title, subtitle, emoji) {
    if (!bannerEl) return;
    document.getElementById("end-emoji").textContent = emoji;
    document.getElementById("end-title").textContent = title;
    document.getElementById("end-sub").textContent = subtitle;
    bannerEl.hidden = false;
  }

  function hideEndBanner() {
    if (bannerEl) bannerEl.hidden = true;
  }

  function startLevel(levelIndex) {
    clearInputs();
    hideEndBanner();
    if (mapOverlay) mapOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    save.lastLevel = levelIndex;
    Engine.writeSave(save);

    state = Engine.createGameState(levelIndex, {
      kidMode: save.kidMode,
      onSound: handleSound,
      onWin: function (result) {
        mode = "ending";
        clearInputs();
        Engine.recordLevelClear(save, result);
        var isFinal = result.index === Levels.LEVEL_COUNT - 1;
        showEndBanner(
          isFinal ? "YOU SAVED THE RAINBOW CAT QUEEN!" : result.code + " CLEARED!",
          "Rescued " + result.rescueCat.name + "! • " + result.treats + " treats • " + result.kittens + "/3 kittens",
          isFinal ? "👑" : "🐱"
        );
        window.setTimeout(function () {
          hideEndBanner();
          triggerBrainBreak(true, result.index + 1).then(function () {
            if (isFinal) {
              openMap(true);
            } else {
              startLevel(result.index + 1);
            }
          });
        }, 1200);
      },
      onLose: function (result) {
        mode = "ending";
        clearInputs();
        showEndBanner(
          "Oh no, try again!",
          result.code + " • " + result.treats + " treats collected",
          "😿"
        );
        window.setTimeout(function () {
          hideEndBanner();
          triggerBrainBreak(false, result.index + 1).then(function () {
            startLevel(result.index);
          });
        }, 1050);
      }
    });

    mode = "playing";
    if (touchControls) touchControls.hidden = false;
    updateHud();
  }

  function setPaused(paused) {
    if (paused && mode === "playing") {
      mode = "paused";
      clearInputs();
      if (pauseOverlay) pauseOverlay.hidden = false;
      if (touchControls) touchControls.hidden = true;
    } else if (!paused && mode === "paused") {
      mode = "playing";
      if (pauseOverlay) pauseOverlay.hidden = true;
      if (touchControls) touchControls.hidden = false;
    }
  }

  /* ---------- World / Level Map ---------- */
  function isLevelUnlocked(idx) {
    return save.unlockAll || idx <= (save.unlocked || 0);
  }

  function renderMap() {
    var tabsEl = document.getElementById("world-tabs");
    var gridEl = document.getElementById("level-grid");
    var statsEl = document.getElementById("map-stats");
    var kidBtn = document.getElementById("toggle-kid-mode");
    var unlockBtn = document.getElementById("toggle-unlock-all");
    var playBtn = document.getElementById("btn-continue");

    if (statsEl) {
      statsEl.textContent = "🐱 " + Engine.countRescued(save) + "/32 Cats • 🐟 " + (save.totalTreats || 0) + " Treats";
    }
    if (kidBtn) {
      kidBtn.setAttribute("aria-pressed", save.kidMode ? "true" : "false");
      kidBtn.textContent = save.kidMode ? "💖 Kid Mode: ON" : "💖 Kid Mode: OFF";
    }
    if (unlockBtn) {
      unlockBtn.setAttribute("aria-pressed", save.unlockAll ? "true" : "false");
      unlockBtn.textContent = save.unlockAll ? "🔓 All 32 Open" : "🔒 Story Order";
    }
    if (playBtn) {
      var contLv = Levels.getLevel(save.lastLevel || 0);
      playBtn.textContent = "▶ Play " + contLv.code + " · " + contLv.name;
    }

    if (tabsEl) {
      tabsEl.innerHTML = "";
      Levels.WORLDS.forEach(function (w, wi) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cb-world-tab" + (wi === selectedWorld ? " is-active" : "");
        btn.style.setProperty("--wcol", w.badgeColor);
        var clearedInWorld = 0;
        for (var s = 0; s < 4; s++) {
          var code = (wi + 1) + "-" + (s + 1);
          if (save.completed[code] && save.completed[code].rescued) clearedInWorld++;
        }
        btn.innerHTML = '<span class="w-em">' + w.emoji + '</span><span class="w-num">W' + (wi + 1) + '</span><span class="w-done">' + clearedInWorld + '/4</span>';
        btn.addEventListener("click", function () {
          Audio.unlock();
          selectedWorld = wi;
          renderMap();
        });
        tabsEl.appendChild(btn);
      });
    }

    if (gridEl) {
      gridEl.innerHTML = "";
      var world = Levels.WORLDS[selectedWorld];
      var heading = document.getElementById("world-heading");
      if (heading) heading.textContent = world.emoji + " World " + world.id + ": " + world.name;

      for (var s = 0; s < 4; s++) {
        (function (stageIdx) {
          var idx = selectedWorld * 4 + stageIdx;
          var lv = Levels.getLevel(idx);
          var unlocked = isLevelUnlocked(idx);
          var done = save.completed[lv.code];
          var card = document.createElement("button");
          card.type = "button";
          card.className = "cb-level-card" + (done && done.rescued ? " is-done" : "") + (!unlocked ? " is-locked" : "");
          card.style.setProperty("--wcol", world.badgeColor);
          card.disabled = !unlocked;
          var themeEmoji = lv.theme === "castle" ? "🏰" : lv.theme === "sky" ? "☁️" : lv.theme === "underground" ? "🕳️" : "🌿";
          var catBadge = done && done.rescued ? "🐱 Rescued " + lv.rescueCat.name : (lv.stage === 4 ? "👑 Boss: " + world.bossName : "Rescue " + lv.rescueCat.name);
          var meta = done
            ? "🐟 " + done.treats + " • 🐾 " + done.kittens + "/3 • ★ " + done.bestScore
            : (unlocked ? themeEmoji + " Tap to play!" : "🔒 Clear " + Levels.getLevel(idx - 1).code);
          card.innerHTML =
            '<span class="lc-top"><strong class="lc-code">' + lv.code + '</strong><span class="lc-ico">' + (done && done.rescued ? "✅" : unlocked ? themeEmoji : "🔒") + '</span></span>' +
            '<span class="lc-name">' + lv.name + '</span>' +
            '<span class="lc-cat">' + catBadge + '</span>' +
            '<span class="lc-meta">' + meta + '</span>';
          if (unlocked) {
            card.addEventListener("click", function () {
              Audio.unlock();
              startLevel(idx);
            });
          }
          gridEl.appendChild(card);
        })(s);
      }
    }
  }

  function openMap(showCongrats) {
    mode = "map";
    clearInputs();
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (touchControls) touchControls.hidden = true;
    selectedWorld = Math.floor((save.lastLevel || 0) / 4);
    renderMap();
    if (mapOverlay) mapOverlay.hidden = false;
    var congratsEl = document.getElementById("map-congrats");
    if (congratsEl) congratsEl.hidden = !showCongrats;
  }

  /* ---------- Canvas Resize & Render Loop ---------- */
  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    cssW = Math.max(300, Math.round(rect.width || window.innerWidth));
    cssH = Math.max(240, Math.round(rect.height || window.innerHeight));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loop(now) {
    var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;

    if (mode === "playing" || mode === "ending") {
      Engine.step(state, input, dt);
      updateHud();
    } else if (mode === "map") {
      /* Gentle animated meadow camera behind the title/map! */
      state.time += dt;
      state.cameraX = 120 + Math.sin(state.time * 0.25) * 120;
    }

    if (ctx) {
      Renderer.render(ctx, state, cssW, cssH);
    }
    rafId = window.requestAnimationFrame(loop);
  }

  /* ---------- Wiring ---------- */
  function bindUi() {
    var soundBtn = document.getElementById("btn-sound");
    function paintSound() {
      if (!soundBtn) return;
      var muted = Audio.isMuted();
      soundBtn.textContent = muted ? "🔇" : "🔊";
      soundBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    }
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        Audio.toggleMute();
        paintSound();
      });
      paintSound();
    }

    var mapBtn = document.getElementById("btn-map");
    if (mapBtn) mapBtn.addEventListener("click", function () { setPaused(true); });

    var contBtn = document.getElementById("btn-continue");
    if (contBtn) contBtn.addEventListener("click", function () {
      Audio.unlock();
      startLevel(save.lastLevel || 0);
    });

    var resumeBtn = document.getElementById("btn-resume");
    if (resumeBtn) resumeBtn.addEventListener("click", function () { setPaused(false); });

    var restartBtn = document.getElementById("btn-restart");
    if (restartBtn) restartBtn.addEventListener("click", function () {
      if (pauseOverlay) pauseOverlay.hidden = true;
      triggerBrainBreak(false, state.levelIndex + 1).then(function () {
        startLevel(state.levelIndex);
      });
    });

    var toMapBtn = document.getElementById("btn-to-map");
    if (toMapBtn) toMapBtn.addEventListener("click", function () { openMap(false); });

    var kidBtn = document.getElementById("toggle-kid-mode");
    if (kidBtn) kidBtn.addEventListener("click", function () {
      save.kidMode = !save.kidMode;
      Engine.writeSave(save);
      renderMap();
    });

    var unlockBtn = document.getElementById("toggle-unlock-all");
    if (unlockBtn) unlockBtn.addEventListener("click", function () {
      save.unlockAll = !save.unlockAll;
      Engine.writeSave(save);
      renderMap();
    });
  }

  function init() {
    bindTouchButtons();
    bindKeyboard();
    bindUi();
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", function () { window.setTimeout(resize, 150); });

    var direct = queryLevelIndex();
    if (direct != null) {
      startLevel(direct);
    } else {
      openMap(false);
    }
    rafId = window.requestAnimationFrame(loop);

    /* Lightweight inspection handle for automated browser verification */
    root.__catBrosTest = {
      getState: function () { return state; },
      getMode: function () { return mode; },
      getSave: function () { return save; },
      startLevel: startLevel,
      openMap: openMap,
      forceWin: function () {
        if (state.level.flagX != null) {
          state.player.x = state.level.flagX * Engine.TILE;
          state.player.y = 7 * Engine.TILE;
        } else if (state.boss) {
          Engine.triggerBridgeDrop(state, false);
        }
      },
      forceLose: function () {
        state.lives = 1;
        Engine.loseLife(state);
      }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
