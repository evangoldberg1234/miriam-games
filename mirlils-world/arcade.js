/* Playable 3D Mini-Games: Star Dash, Cloud Hopper (Obby), and 3D Maze Run. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "game", label: "Game" },
    { id: "hero", label: "Hero" },
    { id: "world", label: "Planet" },
    { id: "treat", label: "Treat" },
    { id: "hazard", label: "Trouble" },
    { id: "speed", label: "Speed" },
    { id: "goal", label: "Goal" }
  ];

  var draft = null;
  var catId = "game";
  var deleteArmed = false;
  var view = null;
  var active = false;
  var playing = false;
  var hudEl = null;
  var bannerEl = null;

  function ensure() {
    if (draft) return;
    var data = store.data();
    if (data.games.length) draft = store.clone(data.games[0]);
    else {
      draft = cat.blankGame();
      if (data.avatars[0]) draft.avatarId = data.avatars[0].id;
      if (data.planets[0]) draft.planetId = data.planets[0].id;
    }
  }

  function speedLevel(id) {
    var found = cat.byId(cat.speeds, id);
    return found ? found.level : 2;
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ":" + (r < 10 ? "0" + r : r);
  }

  function hideBanner() {
    if (bannerEl) bannerEl.hidden = true;
  }

  function showBanner(won, score, elapsed) {
    if (!bannerEl) return;
    ui.clear(bannerEl);
    var title = won ? "🎉 You Did It!" : "Good Try!";
    var sub = won
      ? "Collected " + score + " treats in " + formatTime(elapsed) + "! Leaderboard points added!"
      : "You collected " + score + " treats. Want to jump right back in?";
    bannerEl.appendChild(ui.el("h2", "au-banner-title", title));
    bannerEl.appendChild(ui.el("p", "au-banner-copy", sub));
    var row = ui.el("div", "au-banner-actions");
    var again = ui.btn("au-btn au-btn-main", "▶ Play Again");
    again.addEventListener("click", function () {
      hideBanner();
      launchGame();
    });
    var back = ui.btn("au-btn", "Back to Builder");
    back.addEventListener("click", function () {
      exitGame();
    });
    row.appendChild(again);
    row.appendChild(back);
    bannerEl.appendChild(row);
    bannerEl.hidden = false;
  }

  function paintHud(info) {
    if (!hudEl) return;
    var scoreNode = hudEl.querySelector(".au-gh-score");
    var timeNode = hudEl.querySelector(".au-gh-time");
    var heartsNode = hudEl.querySelector(".au-gh-hearts");
    if (scoreNode) scoreNode.textContent = "⭐ " + info.score + " / " + info.target;
    if (timeNode) timeNode.textContent = "⏱ " + formatTime(info.elapsed);
    if (heartsNode) {
      var h = "";
      var i;
      for (i = 0; i < 3; i++) h += i < info.hearts ? "❤️" : "🤍";
      heartsNode.textContent = h;
    }
  }

  function launchGame() {
    ensure();
    var data = store.data();
    var avatar = store.avatar(draft.avatarId) || data.avatars[0] || cat.blankAvatar();
    var planet = store.planet(draft.planetId) || data.planets[0] || cat.blankPlanet();
    playing = true;
    hideBanner();
    if (window.AUSfx) window.AUSfx.play("pop");
    if (window.AUApp && window.AUApp.setDrawerHidden) window.AUApp.setDrawerHidden(true);
    if (hudEl) hudEl.hidden = false;
    if (window.AU3D) {
      AU3D.setQuickTools([], { hideReset: true });
      AU3D.setControlsVisible(true);
      AU3D.whenReady(function (eng) {
        eng.startMiniGame(draft, avatar, planet, data.houses, data.avatars, {
          onHud: paintHud,
          onFinish: function (won, score, elapsed) {
            if (won && store.note) {
              store.note("visits");
              store.note("builds");
            }
            var after = function () {
              if (playing) showBanner(won, score, elapsed);
            };
            if (window.JoyceBrainBreaks && JoyceBrainBreaks.levelEnd) {
              JoyceBrainBreaks.levelEnd({ won: !!won, level: speedLevel(draft.speed) }).then(after, after);
            } else {
              after();
            }
          }
        });
      });
    }
  }

  function exitGame() {
    playing = false;
    hideBanner();
    if (hudEl) hudEl.hidden = true;
    var eng = window.AU3D && AU3D.engine();
    if (eng) eng.stopMiniGame();
    if (window.AUApp && window.AUApp.setDrawerHidden) window.AUApp.setDrawerHidden(false);
    if (window.AUApp && window.AUApp.setDrawerOpen) window.AUApp.setDrawerOpen(true);
    paint();
  }

  function paintTools() {
    if (!active || playing || !window.AU3D) return;
    var playBtn = ui.btn("au-tool-pill au-tool-play", "▶ Play 3D Game!");
    playBtn.addEventListener("click", launchGame);
    AU3D.setQuickTools([playBtn]);
    AU3D.setControlsVisible(false);
  }

  function sync3D() {
    if (!active || playing || !window.AU3D) return;
    ensure();
    var data = store.data();
    var avatar = store.avatar(draft.avatarId) || data.avatars[0] || cat.blankAvatar();
    var planet = store.planet(draft.planetId) || data.planets[0] || cat.blankPlanet();
    AU3D.whenReady(function (eng) {
      if (!active || playing) return;
      eng.showGamePreview(draft, avatar, planet, data.houses, data.avatars);
    });
  }

  function paintOptions() {
    var data = store.data();
    if (catId === "hero") {
      if (!data.avatars.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a person first."));
        return;
      }
      var heroes = data.avatars.map(function (a) { return { id: a.id, label: a.name }; });
      ui.fillPicks(view.opts, heroes, function (item) { return draft.avatarId === item.id; }, function (item) {
        draft.avatarId = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "world") {
      if (!data.planets.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a planet first."));
        return;
      }
      var worlds = data.planets.map(function (p) { return { id: p.id, label: p.name }; });
      ui.fillPicks(view.opts, worlds, function (item) { return draft.planetId === item.id; }, function (item) {
        draft.planetId = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "game") {
      ui.fillPicks(view.opts, cat.templates, function (item) { return draft.template === item.id; }, function (item) {
        draft.template = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "treat") {
      ui.fillPicks(view.opts, cat.treats, function (item) { return draft.treat === item.id; }, function (item) {
        draft.treat = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "hazard") {
      ui.fillPicks(view.opts, cat.hazards, function (item) { return draft.hazard === item.id; }, function (item) {
        draft.hazard = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "speed") {
      ui.fillPicks(view.opts, cat.speeds, function (item) { return draft.speed === item.id; }, function (item) {
        draft.speed = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    var goals = cat.targets.map(function (t) { return { id: t.id, label: String(t.label) + " treats" }; });
    ui.fillPicks(view.opts, goals, function (item) { return Number(draft.target) === Number(item.id); }, function (item) {
      draft.target = item.id;
      deleteArmed = false;
      paint();
    });
  }

  function paint() {
    if (!view || playing) return;
    ensure();
    var data = store.data();
    var template = cat.byId(cat.templates, draft.template);
    view.hint.textContent = (template ? template.hint : "Pick your hero, planet, and game!") + " Move with thumbstick or WASD + SPACE / JUMP.";
    view.name.value = draft.name || "";
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    paintOptions();
    ui.fillCards(view.gallery, data.games, draft.id, function (item) {
      var world = store.planet(item.planetId);
      return world
        ? draw.planetSvg(world, data.houses, data.avatars, item.name)
        : draw.avatarSvg(store.avatar(item.avatarId) || cat.blankAvatar(), item.name);
    }, function (item) { return item.name; }, function (item) {
      draft = store.clone(item);
      deleteArmed = false;
      paint();
    });
    view.del.textContent = deleteArmed ? "Sure?" : "Delete";
    view.del.disabled = !draft.id;
    if (active) {
      paintTools();
      sync3D();
    }
  }

  function mount(root) {
    view = ui.editor(root);
    hudEl = document.getElementById("au-game-hud");
    bannerEl = document.getElementById("au-game-banner");

    if (hudEl) {
      var exitBtn = hudEl.querySelector(".au-gh-exit");
      if (exitBtn) {
        exitBtn.addEventListener("click", function (event) {
          event.preventDefault();
          exitGame();
        });
      }
    }

    view.name.placeholder = "Game name";
    view.name.addEventListener("input", function () {
      draft.name = view.name.value;
      deleteArmed = false;
    });

    view.playBtn = ui.btn("au-btn au-btn-play", "▶ Play");
    view.save = ui.btn("au-btn au-btn-main", "Save");
    view.fresh = ui.btn("au-btn", "New");
    view.del = ui.btn("au-btn au-btn-quiet", "Delete");
    view.actions.appendChild(view.playBtn);
    view.actions.appendChild(view.save);
    view.actions.appendChild(view.fresh);
    view.actions.appendChild(view.del);

    view.playBtn.addEventListener("click", launchGame);
    view.save.addEventListener("click", function () {
      draft.name = view.name.value.replace(/^\s+|\s+$/g, "");
      var saved = store.saveGame(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("save");
      paint();
    });
    view.fresh.addEventListener("click", function () {
      var data = store.data();
      draft = cat.blankGame();
      if (data.avatars[0]) draft.avatarId = data.avatars[0].id;
      if (data.planets[0]) draft.planetId = data.planets[0].id;
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("tap");
      paint();
      view.name.focus();
    });
    view.del.addEventListener("click", function () {
      if (!draft.id) return;
      if (!deleteArmed) {
        deleteArmed = true;
        view.del.textContent = "Sure?";
        return;
      }
      store.removeGame(draft.id);
      draft = null;
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("erase");
      paint();
    });

    if (store.onSwitch) {
      store.onSwitch(function () {
        if (playing) exitGame();
        draft = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view && !playing) paint(); });
    paint();
  }

  window.AUGames = {
    mount: mount,
    activate: function () {
      active = true;
      paint();
    },
    deactivate: function () {
      if (playing) exitGame();
      active = false;
    },
    pause: function () {
      if (playing) exitGame();
    },
    resume: function () {
      if (active && !playing) paint();
    },
    playNow: launchGame
  };
})();
