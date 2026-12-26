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
  var handoffOverlay = document.getElementById("handoff-overlay");
  var matchOverOverlay = document.getElementById("match-over-overlay");
  var bannerEl = document.getElementById("end-banner");
  var touchControls = document.getElementById("touch-controls");

  var save = Engine.loadSave();
  var selectedWorld = Math.floor((save.lastLevel || 0) / 4);
  var mode = "map"; // map | playing | paused | ending | break | handoff | matchover
  var playerCount = 1;
  var match = Engine.createMatch({ playerCount: 1, kidMode: save.kidMode });
  var pendingHandoff = null;
  var state = Engine.createGameState(save.lastLevel || 0, { kidMode: save.kidMode });
  var rafId = 0;
  var lastTime = 0;
  var cssW = 800;
  var cssH = 600;
  var movePointer = null;
  var actionPointers = {};
  var pipePointer = null;
  var keyState = {};
  var breakInFlight = false;
  var touchSprint = false;

  function queryLevelIndex() {
    var m = /[?&]level=([1-8]-[1-4])/.exec(window.location.search || "");
    if (!m) return null;
    return Levels.getLevelByCode(m[1]).index;
  }

  function queryPlayerCount() {
    var m = /[?&]players=([12])/.exec(window.location.search || "");
    return m ? Number(m[1]) : 1;
  }

  function isTwoPlayer() {
    return playerCount === 2;
  }

  function playerLabel(index) {
    return index === 1 ? "P2" : "P1";
  }

  function activeSlot() {
    return match.players[match.activeIndex];
  }

  function hideTurnOverlays() {
    if (handoffOverlay) handoffOverlay.hidden = true;
    if (matchOverOverlay) matchOverOverlay.hidden = true;
    pendingHandoff = null;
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
  var input = { left: false, right: false, down: false, jump: false, run: false, yarn: false, touch: false };

  function haptic() {
    try {
      if (navigator.vibrate) navigator.vibrate(8);
    } catch (err) { /* ignore unsupported or blocked vibration */ }
  }

  function anyAction(act) {
    var ids = Object.keys(actionPointers);
    for (var i = 0; i < ids.length; i++) {
      if (actionPointers[ids[i]] === act) return true;
    }
    return false;
  }

  function syncInput() {
    var pLeft = !!(movePointer && movePointer.horiz === "left");
    var pRight = !!(movePointer && movePointer.horiz === "right");
    var pDown = !!(movePointer && movePointer.down) || pipePointer != null;
    var pJump = anyAction("jump");
    var pYarn = anyAction("yarn");
    touchSprint = !!(movePointer && (pLeft || pRight));
    input.left = pLeft || !!(keyState.ArrowLeft || keyState.KeyA);
    input.right = pRight || !!(keyState.ArrowRight || keyState.KeyD);
    input.down = pDown || !!(keyState.ArrowDown || keyState.KeyS);
    input.jump = pJump || !!(keyState.Space || keyState.ArrowUp || keyState.KeyW || keyState.KeyZ);
    input.yarn = pYarn || !!(keyState.KeyX || keyState.KeyJ);
    input.run = !!(keyState.ShiftLeft || keyState.ShiftRight || keyState.KeyX);
    input.touch = touchSprint;
  }

  function updateButtonVisuals() {
    var pad = document.getElementById("dpad-zone");
    var jumpBtn = document.getElementById("btn-jump");
    var yarnBtn = document.getElementById("btn-yarn");
    var pipeBtn = document.getElementById("btn-pipe");
    if (pad) {
      pad.classList.toggle("is-left", !!(movePointer && movePointer.horiz === "left"));
      pad.classList.toggle("is-right", !!(movePointer && movePointer.horiz === "right"));
      pad.classList.toggle("is-down", !!(movePointer && movePointer.down));
    }
    if (jumpBtn) jumpBtn.classList.toggle("is-down", anyAction("jump"));
    if (yarnBtn) yarnBtn.classList.toggle("is-down", anyAction("yarn"));
    if (pipeBtn) pipeBtn.classList.toggle("is-down", pipePointer != null || !!(movePointer && movePointer.down));
  }

  function clearInputs() {
    movePointer = null;
    actionPointers = {};
    pipePointer = null;
    keyState = {};
    touchSprint = false;
    syncInput();
    updateButtonVisuals();
  }

  function pointInRect(rect, x, y, pad) {
    pad = pad || 0;
    return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
  }

  function bindTouchButtons() {
    var dpad = document.getElementById("dpad-zone");
    var actionZone = document.getElementById("action-zone");
    var jumpHit = document.getElementById("jump-hit");
    var yarnBtn = document.getElementById("btn-yarn");
    var pipeBtn = document.getElementById("btn-pipe");

    function readMovePad(clientX, clientY) {
      var rect = dpad.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var dx = clientX - cx;
      var dy = clientY - cy;
      var horiz;
      if (dx < -8) horiz = "left";
      else if (dx > 8) horiz = "right";
      else horiz = (movePointer && movePointer.horiz) || (dx < 0 ? "left" : "right");
      var down = dy > Math.max(26, rect.height * 0.34);
      return { horiz: horiz, down: down };
    }

    function applyMove(clientX, clientY) {
      if (!movePointer) return;
      var next = readMovePad(clientX, clientY);
      movePointer.horiz = next.horiz;
      movePointer.down = next.down;
      syncInput();
      updateButtonVisuals();
    }

    function actionFromPoint(clientX, clientY) {
      if (yarnBtn) {
        var yr = yarnBtn.getBoundingClientRect();
        if (pointInRect(yr, clientX, clientY, 10)) return "yarn";
      }
      if (jumpHit) {
        var jr = jumpHit.getBoundingClientRect();
        if (pointInRect(jr, clientX, clientY, 12)) return "jump";
      }
      return "jump";
    }

    if (dpad) {
      dpad.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        if (mode !== "playing") return;
        ev.preventDefault();
        haptic();
        movePointer = { id: ev.pointerId, horiz: "right", down: false };
        try { dpad.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        applyMove(ev.clientX, ev.clientY);
      });
      dpad.addEventListener("pointermove", function (ev) {
        if (!movePointer || ev.pointerId !== movePointer.id) return;
        ev.preventDefault();
        applyMove(ev.clientX, ev.clientY);
      });
      function releaseMove(ev) {
        if (movePointer && ev.pointerId === movePointer.id) {
          movePointer = null;
          syncInput();
          updateButtonVisuals();
        }
      }
      dpad.addEventListener("pointerup", releaseMove);
      dpad.addEventListener("pointercancel", releaseMove);
    }

    if (actionZone) {
      actionZone.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        if (mode !== "playing") return;
        ev.preventDefault();
        haptic();
        actionPointers[ev.pointerId] = actionFromPoint(ev.clientX, ev.clientY);
        try { actionZone.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        syncInput();
        updateButtonVisuals();
      });
      actionZone.addEventListener("pointermove", function (ev) {
        if (!(ev.pointerId in actionPointers)) return;
        ev.preventDefault();
        /* Keep the captured action even if the thumb drifts off the button. */
        syncInput();
        updateButtonVisuals();
      });
      function releaseAction(ev) {
        if (ev.pointerId in actionPointers) {
          delete actionPointers[ev.pointerId];
          syncInput();
          updateButtonVisuals();
        }
      }
      actionZone.addEventListener("pointerup", releaseAction);
      actionZone.addEventListener("pointercancel", releaseAction);
    }

    if (pipeBtn) {
      pipeBtn.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        if (mode !== "playing") return;
        ev.preventDefault();
        haptic();
        pipePointer = ev.pointerId;
        try { pipeBtn.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        syncInput();
        updateButtonVisuals();
      });
      pipeBtn.addEventListener("pointermove", function (ev) {
        if (pipePointer !== ev.pointerId) return;
        ev.preventDefault();
      });
      function releasePipe(ev) {
        if (pipePointer === ev.pointerId) {
          pipePointer = null;
          syncInput();
          updateButtonVisuals();
        }
      }
      pipeBtn.addEventListener("pointerup", releasePipe);
      pipeBtn.addEventListener("pointercancel", releasePipe);
    }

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
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState !== "visible") clearInputs();
    });
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    var lvlEl = document.getElementById("hud-level");
    var treatsEl = document.getElementById("hud-treats");
    var scoreEl = document.getElementById("hud-score");
    var catsEl = document.getElementById("hud-cats");
    var livesEl = document.getElementById("hud-lives");
    var powerEl = document.getElementById("hud-power");
    var playerWrap = document.getElementById("hud-player-wrap");
    var playerEl = document.getElementById("hud-player");
    var yarnBtn = document.getElementById("btn-yarn");

    if (playerWrap) {
      playerWrap.hidden = !isTwoPlayer();
      playerWrap.classList.toggle("is-p1", match.activeIndex === 0);
      playerWrap.classList.toggle("is-p2", match.activeIndex === 1);
    }
    if (playerEl) playerEl.textContent = playerLabel(match.activeIndex);
    var hudSlot = (mode === "handoff" || mode === "matchover") ? activeSlot() : null;
    var hudCode = hudSlot ? Levels.getLevel(hudSlot.levelIndex || 0).code : state.code;
    var hudTreats = hudSlot ? hudSlot.treats : state.treats;
    var hudScore = hudSlot ? hudSlot.score : state.score;
    var hudLives = hudSlot ? hudSlot.lives : state.lives;
    if (lvlEl) lvlEl.textContent = hudCode;
    if (treatsEl) treatsEl.textContent = String(hudTreats);
    if (scoreEl) scoreEl.textContent = String(hudScore);
    if (catsEl) catsEl.textContent = state.kittensFound + "/3";
    if (livesEl) {
      livesEl.textContent = Engine.heartsLabel(hudLives);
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
    var pipeBtn = document.getElementById("btn-pipe");
    if (pipeBtn) {
      var showPipe = mode === "playing" && Engine.nearBonusPipe(state);
      pipeBtn.hidden = !showPipe;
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

  function showHandoff(playerIndex) {
    var slot = match.players[playerIndex];
    var lv = Levels.getLevel(slot.levelIndex || 0);
    mode = "handoff";
    pendingHandoff = playerIndex;
    clearInputs();
    hideEndBanner();
    if (touchControls) touchControls.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (mapOverlay) mapOverlay.hidden = true;
    if (matchOverOverlay) matchOverOverlay.hidden = true;
    var badge = document.getElementById("handoff-badge");
    var title = document.getElementById("handoff-title");
    var levelEl = document.getElementById("handoff-level");
    var scoreEl = document.getElementById("handoff-score");
    var livesEl = document.getElementById("handoff-lives");
    if (badge) {
      badge.textContent = playerLabel(playerIndex);
      badge.classList.toggle("is-p1", playerIndex === 0);
      badge.classList.toggle("is-p2", playerIndex === 1);
    }
    if (title) title.textContent = "PLAYER " + (playerIndex + 1) + "'S TURN!";
    if (levelEl) levelEl.textContent = "World " + lv.code + " · " + lv.name;
    if (scoreEl) scoreEl.textContent = "★ " + (slot.score || 0);
    if (livesEl) livesEl.textContent = Engine.heartsLabel(slot.lives);
    if (handoffOverlay) handoffOverlay.hidden = false;
    updateHud();
  }

  function showMatchOver() {
    var summary = Engine.handleMatchAfterGameOver(match);
    var p1 = match.players[0];
    var p2 = match.players[1];
    mode = "matchover";
    clearInputs();
    hideEndBanner();
    if (touchControls) touchControls.hidden = true;
    if (handoffOverlay) handoffOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (mapOverlay) mapOverlay.hidden = true;
    var winnerEl = document.getElementById("match-winner");
    if (winnerEl) {
      if (summary.winner === 0) winnerEl.textContent = "PLAYER 1 WINS!";
      else if (summary.winner === 1) winnerEl.textContent = "PLAYER 2 WINS!";
      else winnerEl.textContent = "It's a tie!";
    }
    var p1Score = document.getElementById("match-p1-score");
    var p2Score = document.getElementById("match-p2-score");
    var p1Level = document.getElementById("match-p1-level");
    var p2Level = document.getElementById("match-p2-level");
    if (p1Score) p1Score.textContent = "★ " + (p1.score || 0);
    if (p2Score) p2Score.textContent = "★ " + (p2.score || 0);
    if (p1Level) p1Level.textContent = Levels.getLevel(p1.levelIndex || 0).code;
    if (p2Level) p2Level.textContent = Levels.getLevel(p2.levelIndex || 0).code;
    if (matchOverOverlay) matchOverOverlay.hidden = false;
  }

  function beginActiveTurn() {
    var slot = activeSlot();
    hideTurnOverlays();
    startLevel(slot.levelIndex || 0, slot);
  }

  function startTwoPlayerMatch(levelIndex) {
    playerCount = 2;
    match = Engine.createMatch({ playerCount: 2, kidMode: save.kidMode });
    if (levelIndex) {
      match.players[0].levelIndex = levelIndex;
      match.players[1].levelIndex = levelIndex;
    }
    hideTurnOverlays();
    startLevel(match.players[0].levelIndex || 0, match.players[0]);
  }

  function startLevel(levelIndex, run) {
    clearInputs();
    hideEndBanner();
    hideTurnOverlays();
    if (mapOverlay) mapOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (!isTwoPlayer()) {
      save.lastLevel = levelIndex;
      Engine.writeSave(save);
    }

    var opts = {
      kidMode: save.kidMode,
      heroId: isTwoPlayer() ? match.activeIndex : 0,
      onSound: handleSound,
      onLifeLost: function () {
        if (!isTwoPlayer()) return false;
        Engine.snapshotPlayerFromState(activeSlot(), state);
        var death = Engine.handleMatchDeath(match, state);
        updateHud();
        if (death.type === "handoff") {
          mode = "ending";
          window.setTimeout(function () {
            showHandoff(death.playerIndex);
          }, 450);
          return true;
        }
        return false;
      },
      onWin: function (result) {
        mode = "ending";
        clearInputs();
        var carried = Engine.captureRun(state);
        Engine.recordLevelClear(save, result);
        var isFinal = result.index === Levels.LEVEL_COUNT - 1;
        if (isTwoPlayer()) Engine.handleMatchWin(match, state);
        showEndBanner(
          isFinal ? "YOU SAVED THE RAINBOW CAT QUEEN!" : result.code + " CLEARED!",
          "Rescued " + result.rescueCat.name + "! • " + result.treats + " treats • " + result.kittens + "/3 kittens",
          isFinal ? "👑" : "🐱"
        );
        window.setTimeout(function () {
          hideEndBanner();
          triggerBrainBreak(true, result.index + 1).then(function () {
            if (isFinal) {
              if (isTwoPlayer()) {
                var after = Engine.handleMatchAfterCampaign(match);
                if (after.type === "handoff") showHandoff(after.playerIndex);
                else showMatchOver();
              } else {
                openMap(true);
              }
            } else if (isTwoPlayer()) {
              beginActiveTurn();
            } else {
              startLevel(result.index + 1, carried);
            }
          });
        }, 1200);
      },
      onLose: function (result) {
        mode = "ending";
        clearInputs();
        updateHud();
        if (isTwoPlayer()) {
          Engine.handleMatchDeath(match, state);
          showEndBanner(
            "PLAYER " + (match.activeIndex + 1) + " — GAME OVER",
            "Finish your Brain Break, then pass the iPad!",
            "😿"
          );
        } else {
          showEndBanner(
            "GAME OVER",
            "Finish your Brain Break to start fresh at 1-1!",
            "😿"
          );
        }
        window.setTimeout(function () {
          hideEndBanner();
          triggerBrainBreak(false, result.index + 1).then(function () {
            if (isTwoPlayer()) {
              var after = Engine.handleMatchAfterGameOver(match);
              if (after.type === "handoff") {
                showHandoff(after.playerIndex);
              } else {
                Engine.resetRunSave(save);
                Engine.writeSave(save);
                showMatchOver();
              }
            } else {
              Engine.resetRunSave(save);
              Engine.writeSave(save);
              startLevel(0);
            }
          });
        }, 1050);
      }
    };
    if (run) {
      if (run.lives != null) opts.lives = run.lives;
      if (run.score != null) opts.score = run.score;
      if (run.power) opts.power = run.power;
      if (run.treats != null) opts.treats = run.treats;
      if (run.checkpointX != null) opts.checkpointX = run.checkpointX;
      if (run.checkpointY != null) opts.checkpointY = run.checkpointY;
    }
    state = Engine.createGameState(levelIndex, opts);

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
    var mode1 = document.getElementById("btn-mode-1p");
    var mode2 = document.getElementById("btn-mode-2p");
    var modeHint = document.getElementById("mode-hint");
    if (mode1) {
      mode1.classList.toggle("is-active", playerCount === 1);
      mode1.setAttribute("aria-pressed", playerCount === 1 ? "true" : "false");
    }
    if (mode2) {
      mode2.classList.toggle("is-active", playerCount === 2);
      mode2.setAttribute("aria-pressed", playerCount === 2 ? "true" : "false");
    }
    if (modeHint) {
      modeHint.textContent = playerCount === 2
        ? "Take turns! Pass the iPad when someone loses a life."
        : "Solo adventure — just like always!";
    }
    if (playBtn) {
      if (playerCount === 2) {
        playBtn.textContent = "▶ Play 2 Players · World 1-1";
      } else {
        var contLv = Levels.getLevel(save.lastLevel || 0);
        playBtn.textContent = "▶ Play " + contLv.code + " · " + contLv.name;
      }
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
              if (playerCount === 2) startTwoPlayerMatch(idx);
              else startLevel(idx);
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
    hideTurnOverlays();
    if (touchControls) touchControls.hidden = true;
    selectedWorld = Math.floor((save.lastLevel || 0) / 4);
    renderMap();
    if (mapOverlay) mapOverlay.hidden = false;
    var congratsEl = document.getElementById("map-congrats");
    if (congratsEl) congratsEl.hidden = !showCongrats;
  }

  /* ---------- Canvas Resize & Render Loop ---------- */
  function portraitDeckActive() {
    return window.matchMedia("(orientation: portrait) and (max-width: 600px)").matches;
  }

  function layoutBottomPad() {
    if (portraitDeckActive() || mode !== "playing") return 0;
    if (!touchControls || touchControls.hidden) return 0;
    var row = touchControls.querySelector(".cb-controls-row") || touchControls;
    return Math.round(row.getBoundingClientRect().height + 8);
  }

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
      state.viewBottomPad = layoutBottomPad();
      Engine.step(state, input, dt);
      updateHud();
    } else if (mode === "map") {
      state.viewBottomPad = 0;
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

    var mode1Btn = document.getElementById("btn-mode-1p");
    if (mode1Btn) mode1Btn.addEventListener("click", function () {
      Audio.unlock();
      playerCount = 1;
      match = Engine.createMatch({ playerCount: 1, kidMode: save.kidMode });
      renderMap();
    });

    var mode2Btn = document.getElementById("btn-mode-2p");
    if (mode2Btn) mode2Btn.addEventListener("click", function () {
      Audio.unlock();
      playerCount = 2;
      match = Engine.createMatch({ playerCount: 2, kidMode: save.kidMode });
      renderMap();
    });

    var contBtn = document.getElementById("btn-continue");
    if (contBtn) contBtn.addEventListener("click", function () {
      Audio.unlock();
      if (playerCount === 2) startTwoPlayerMatch(0);
      else startLevel(save.lastLevel || 0);
    });

    var readyBtn = document.getElementById("btn-ready");
    if (readyBtn) readyBtn.addEventListener("click", function () {
      Audio.unlock();
      if (mode !== "handoff") return;
      beginActiveTurn();
    });

    var playAgainBtn = document.getElementById("btn-play-again");
    if (playAgainBtn) playAgainBtn.addEventListener("click", function () {
      Audio.unlock();
      startTwoPlayerMatch(0);
    });

    var resumeBtn = document.getElementById("btn-resume");
    if (resumeBtn) resumeBtn.addEventListener("click", function () { setPaused(false); });

    var restartBtn = document.getElementById("btn-restart");
    if (restartBtn) restartBtn.addEventListener("click", function () {
      if (pauseOverlay) pauseOverlay.hidden = true;
      triggerBrainBreak(false, state.levelIndex + 1).then(function () {
        if (isTwoPlayer()) {
          Engine.snapshotPlayerFromState(activeSlot(), state);
          startLevel(state.levelIndex, activeSlot());
        } else {
          startLevel(state.levelIndex, Engine.captureRun(state));
        }
      });
    });

    var toMapBtn = document.getElementById("btn-to-map");
    if (toMapBtn) toMapBtn.addEventListener("click", function () { openMap(false); });

    var kidBtn = document.getElementById("toggle-kid-mode");
    if (kidBtn) kidBtn.addEventListener("click", function () {
      save.kidMode = !save.kidMode;
      match.kidMode = save.kidMode;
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
    var queriedPlayers = queryPlayerCount();
    if (queriedPlayers === 2) {
      playerCount = 2;
      match = Engine.createMatch({ playerCount: 2, kidMode: save.kidMode });
    }
    if (direct != null) {
      if (playerCount === 2) startTwoPlayerMatch(direct);
      else startLevel(direct);
    } else {
      openMap(false);
    }
    rafId = window.requestAnimationFrame(loop);

    /* Lightweight inspection handle for automated browser verification */
    root.__catBrosTest = {
      getState: function () { return state; },
      getMode: function () { return mode; },
      getSave: function () { return save; },
      getMatch: function () { return match; },
      getPlayerCount: function () { return playerCount; },
      getInput: function () { return input; },
      startLevel: startLevel,
      startTwoPlayerMatch: startTwoPlayerMatch,
      openMap: openMap,
      showHandoff: showHandoff,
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
      },
      forceDeath: function () {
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
