/* Planets: 3D Floating Island / Mini-Planet Creator & Explorer across 7 rich biomes. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "biome", label: "Biome" },
    { id: "extras", label: "Extras" },
    { id: "houses", label: "Houses" },
    { id: "people", label: "People" }
  ];

  var MOONS = [
    { id: 0, label: "0 moons" },
    { id: 1, label: "1 moon" },
    { id: 2, label: "2 moons" },
    { id: 3, label: "3 moons" }
  ];

  var draft = null;
  var catId = "biome";
  var armed = null;
  var deleteArmed = false;
  var view = null;
  var active = false;
  var subMode = "look"; // look | place | walk

  function ensure() {
    if (draft) return;
    var data = store.data();
    if (data.planets.length) draft = store.clone(data.planets[0]);
    else draft = cat.blankPlanet();
  }

  function placed(list, id) {
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function togglePlace(kind, id) {
    var list = kind === "house" ? draft.houses : draft.people;
    var cap = kind === "house" ? 4 : 6;
    var have = placed(list, id);
    if (have) {
      var kept = list.filter(function (s) { return s.id !== id; });
      if (kind === "house") draft.houses = kept;
      else draft.people = kept;
      if (armed && armed.id === id) armed = null;
      if (window.AUSfx) window.AUSfx.play("erase");
      return;
    }
    if (list.length >= cap) {
      view.hint.textContent = kind === "house" ? "Four houses fit on a planet." : "Six people fit on a planet.";
      return;
    }
    var angle = (list.length * 1.35) - 0.9;
    var rad = kind === "house" ? 4.4 : 3.2;
    list.push({
      id: id,
      t: Math.max(0.1, Math.min(0.9, 0.25 + list.length * 0.18)),
      x: Math.cos(angle) * rad,
      z: Math.sin(angle) * rad
    });
    if (kind === "house") store.note("builds");
    armed = { kind: kind, id: id };
    if (window.AUSfx) window.AUSfx.play("place");
    var eng = window.AU3D && AU3D.engine();
    if (eng) eng.sparkleAt(Math.cos(angle) * rad, 1.0, Math.sin(angle) * rad, 16);
  }

  function handleFloor(pt, phase) {
    if (phase !== "up" || !pt || !armed) return;
    var list = armed.kind === "house" ? draft.houses : draft.people;
    var spot = placed(list, armed.id);
    if (!spot) return;
    var d = Math.hypot(pt.x, pt.z);
    var maxR = 7.4;
    var nx = d > maxR ? (pt.x / d) * maxR : pt.x;
    var nz = d > maxR ? (pt.z / d) * maxR : pt.z;
    spot.x = Number(nx.toFixed(2));
    spot.z = Number(nz.toFixed(2));
    spot.t = Math.max(0, Math.min(1, (nx + 7.4) / 14.8));
    if (window.AUSfx) window.AUSfx.play("place");
    var eng = window.AU3D && AU3D.engine();
    if (eng) eng.sparkleAt(spot.x, 0.9, spot.z, 14);
    sync3D();
  }

  function setMode(next) {
    subMode = next;
    if (window.AUSfx) window.AUSfx.play("tap");
    if (window.AUApp && window.AUApp.setDrawerOpen) {
      window.AUApp.setDrawerOpen(next !== "walk");
    }
    var eng = window.AU3D && AU3D.engine();
    if (eng) eng.setPlanetMode(next, store.data().avatars);
    paintTools();
    paintHint();
  }

  function paintTools() {
    if (!active || !window.AU3D) return;
    var btns = [];

    var orbitBtn = ui.btn("au-tool-pill" + (subMode === "look" ? " is-on" : ""), "🪐 Orbit");
    orbitBtn.addEventListener("click", function () { setMode("look"); });
    btns.push(orbitBtn);

    var placeBtn = ui.btn("au-tool-pill" + (subMode === "place" ? " is-on" : ""), "📍 Place");
    placeBtn.addEventListener("click", function () { setMode("place"); });
    btns.push(placeBtn);

    var walkBtn = ui.btn("au-tool-pill" + (subMode === "walk" ? " is-on" : ""), "🚶 Walk");
    walkBtn.addEventListener("click", function () { setMode(subMode === "walk" ? "look" : "walk"); });
    btns.push(walkBtn);

    AU3D.setQuickTools(btns);
    AU3D.setControlsVisible(subMode === "walk");
  }

  function paintHint() {
    if (!view) return;
    var hint = "Drag to orbit your 3D planet! Tap Walk to explore on foot.";
    if (subMode === "walk") hint = "Use the thumbstick or WASD + SPACE / JUMP to explore your planet!";
    else if (subMode === "place") hint = armed ? "Tap anywhere on the planet ground to move your selected item!" : "Pick a house or person below, then tap the ground to move it.";
    else if (catId === "houses" || catId === "people") hint = "Tap a name to add it to your planet! Use 📍 Place to move it.";
    view.hint.textContent = hint;
  }

  function sync3D() {
    if (!active || !window.AU3D) return;
    ensure();
    var data = store.data();
    AU3D.whenReady(function (eng) {
      if (!active) return;
      eng.showPlanet(draft, data.houses, data.avatars, {
        walk: subMode === "walk",
        place: subMode === "place",
        armed: armed,
        onFloor: handleFloor
      });
    });
  }

  function paintOptions() {
    var data = store.data();
    if (catId === "biome") {
      ui.fillPicks(view.opts, cat.biomes, function (item) { return draft.biome === item.id; }, function (item) {
        draft.biome = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "extras") {
      var extras = [
        { id: "rings", label: draft.rings ? "💫 Rings on" : "Rings off" },
        { id: "glow", label: draft.glow ? "✨ Glow on" : "Glow off" },
        { id: "stars", label: draft.stars ? "⭐ Stars on" : "Stars off" }
      ];
      ui.fillPicks(view.opts, extras, function (item) { return !!draft[item.id]; }, function (item) {
        draft[item.id] = !draft[item.id];
        deleteArmed = false;
        paint();
      });
      var i;
      for (i = 0; i < MOONS.length; i++) {
        (function (moon) {
          var on = Number(draft.moons) === moon.id;
          var b = ui.btn("au-pick" + (on ? " is-on" : ""), "🌙 " + moon.label);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.addEventListener("click", function () {
            if (window.AUSfx) window.AUSfx.play("pop");
            draft.moons = moon.id;
            deleteArmed = false;
            paint();
          });
          view.opts.appendChild(b);
        })(MOONS[i]);
      }
      return;
    }
    if (catId === "houses") {
      if (!data.houses.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a house first."));
        return;
      }
      var houses = data.houses.map(function (h) { return { id: h.id, label: h.name }; });
      ui.fillPicks(view.opts, houses, function (item) { return !!placed(draft.houses, item.id); }, function (item) {
        deleteArmed = false;
        togglePlace("house", item.id);
        paint();
      });
      return;
    }
    if (!data.avatars.length) {
      ui.clear(view.opts);
      view.opts.appendChild(ui.el("p", "au-empty", "Save a person first."));
      return;
    }
    var people = data.avatars.map(function (a) { return { id: a.id, label: a.name }; });
    ui.fillPicks(view.opts, people, function (item) { return !!placed(draft.people, item.id); }, function (item) {
      deleteArmed = false;
      togglePlace("person", item.id);
      paint();
    });
  }

  function paint() {
    if (!view) return;
    ensure();
    if (!draft.houses) draft.houses = [];
    if (!draft.people) draft.people = [];
    var data = store.data();
    view.name.value = draft.name || "";
    paintHint();
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    paintOptions();
    ui.fillCards(view.gallery, data.planets, draft.id, function (item) {
      return draw.planetSvg(item, data.houses, data.avatars, item.name);
    }, function (item) { return item.name; }, function (item) {
      draft = store.clone(item);
      armed = null;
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
    view.name.placeholder = "Planet name";
    view.name.addEventListener("input", function () {
      draft.name = view.name.value;
      deleteArmed = false;
    });
    view.save = ui.btn("au-btn au-btn-main", "Save");
    view.fresh = ui.btn("au-btn", "New");
    view.del = ui.btn("au-btn au-btn-quiet", "Delete");
    view.actions.appendChild(view.save);
    view.actions.appendChild(view.fresh);
    view.actions.appendChild(view.del);

    view.save.addEventListener("click", function () {
      draft.name = view.name.value.replace(/^\s+|\s+$/g, "");
      var saved = store.savePlanet(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("save");
      var eng = window.AU3D && AU3D.engine();
      if (eng) eng.sparkleAt(0, 2.0, 0, 22);
      paint();
    });

    view.fresh.addEventListener("click", function () {
      draft = cat.blankPlanet();
      armed = null;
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
      store.removePlanet(draft.id);
      draft = null;
      armed = null;
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("erase");
      paint();
    });

    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        armed = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view) paint(); });
    paint();
  }

  window.AUPlanets = {
    mount: mount,
    activate: function () {
      active = true;
      subMode = "look";
      paint();
    },
    deactivate: function () {
      active = false;
      subMode = "look";
    }
  };
})();
