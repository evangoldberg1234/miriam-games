/* Houses: 3D Dollhouse Builder & Walk-In Interior with pop-in furniture & drag/rotate/erase. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "stuff", label: "Furniture" },
    { id: "style", label: "Style" },
    { id: "wall", label: "Walls" },
    { id: "trim", label: "Roof" },
    { id: "guests", label: "People" }
  ];

  var draft = null;
  var catId = "stuff";
  var tool = "bed";
  var selected = null;
  var deleteArmed = false;
  var view = null;
  var active = false;
  var subMode = "place"; // look | place | walk
  var drag = null;
  var lastPopKey = null;

  function ensure() {
    if (draft) return;
    var data = store.data();
    if (data.houses.length) draft = store.clone(data.houses[0]);
    else draft = cat.blankHouse();
  }

  function itemAt(c, r) {
    var items = draft.items || [];
    var i;
    for (i = 0; i < items.length; i++) {
      if (items[i].c === c && items[i].r === r) return items[i];
    }
    return null;
  }

  function removeItem(item) {
    var next = [];
    var i;
    for (i = 0; i < draft.items.length; i++) if (draft.items[i] !== item) next.push(draft.items[i]);
    draft.items = next;
    if (selected === item) selected = null;
  }

  function guestOn(id) {
    var list = draft.guests || [];
    var i;
    for (i = 0; i < list.length; i++) if (list[i] === id) return true;
    return false;
  }

  function handleFloor(pt, phase) {
    var eng = window.AU3D && AU3D.engine();
    if (!eng || !pt) return;
    var cell = eng.cellOf(pt.x, pt.z);
    if (!cell) return;
    var existing = itemAt(cell.c, cell.r);

    if (phase === "down") {
      drag = { item: existing, c: cell.c, r: cell.r, moved: false };
      if (existing) selected = existing;
      return;
    }
    if (!drag) return;

    if (phase === "move" && drag.item && (cell.c !== drag.item.c || cell.r !== drag.item.r)) {
      if (!existing) {
        drag.item.c = cell.c;
        drag.item.r = cell.r;
        drag.moved = true;
        selected = drag.item;
        sync3D();
      } else if (existing !== drag.item) {
        var oc = drag.item.c;
        var or = drag.item.r;
        drag.item.c = existing.c;
        drag.item.r = existing.r;
        existing.c = oc;
        existing.r = or;
        drag.moved = true;
        selected = drag.item;
        sync3D();
      }
      return;
    }

    if (phase === "up") {
      if (drag.moved) {
        if (window.AUSfx) window.AUSfx.play("pop");
        var movedSpot = eng.cellCenter(drag.item.c, drag.item.r);
        eng.sparkleAt(movedSpot.x, 0.5, movedSpot.z, 10);
      } else if (tool === "erase" && existing) {
        var delSpot = eng.cellCenter(existing.c, existing.r);
        removeItem(existing);
        if (window.AUSfx) window.AUSfx.play("erase");
        eng.sparkleAt(delSpot.x, 0.4, delSpot.z, 8);
      } else if (!existing && tool && tool !== "erase") {
        var placed = { kind: tool, c: cell.c, r: cell.r, rot: 0 };
        draft.items.push(placed);
        selected = placed;
        lastPopKey = placed.c + ":" + placed.r + ":" + placed.kind;
        store.note("builds");
        if (window.AUSfx) window.AUSfx.play("place");
        var spot = eng.cellCenter(cell.c, cell.r);
        eng.sparkleAt(spot.x, 0.55, spot.z, 16);
      } else if (existing) {
        selected = existing;
        if (window.AUSfx) window.AUSfx.play("tap");
      }
      drag = null;
      deleteArmed = false;
      paintTools();
      sync3D();
    }
  }

  function setMode(next) {
    subMode = next;
    if (window.AUSfx) window.AUSfx.play("tap");
    if (window.AUApp && window.AUApp.setDrawerOpen) {
      window.AUApp.setDrawerOpen(next !== "walk");
    }
    var eng = window.AU3D && AU3D.engine();
    if (eng) eng.setHouseMode(next, store.data().avatars);
    paintTools();
    paintHint();
  }

  function paintTools() {
    if (!active || !window.AU3D) return;
    var btns = [];

    var orbitBtn = ui.btn("au-tool-pill" + (subMode === "look" ? " is-on" : ""), "👀 Orbit");
    orbitBtn.addEventListener("click", function () { setMode("look"); });
    btns.push(orbitBtn);

    var placeBtn = ui.btn("au-tool-pill" + (subMode === "place" ? " is-on" : ""), "🪑 Place");
    placeBtn.addEventListener("click", function () { setMode("place"); });
    btns.push(placeBtn);

    var walkBtn = ui.btn("au-tool-pill" + (subMode === "walk" ? " is-on" : ""), "🚶 Walk");
    walkBtn.addEventListener("click", function () { setMode(subMode === "walk" ? "look" : "walk"); });
    btns.push(walkBtn);

    if (selected && subMode !== "walk") {
      var rotBtn = ui.btn("au-tool-pill", "🔄 Rotate");
      rotBtn.addEventListener("click", function () {
        if (!selected) return;
        selected.rot = ((selected.rot || 0) + 1) % 4;
        if (window.AUSfx) window.AUSfx.play("pop");
        sync3D();
      });
      btns.push(rotBtn);

      var delBtn = ui.btn("au-tool-pill", "🗑️ Remove");
      delBtn.addEventListener("click", function () {
        if (!selected) return;
        removeItem(selected);
        if (window.AUSfx) window.AUSfx.play("erase");
        paintTools();
        sync3D();
      });
      btns.push(delBtn);
    }

    AU3D.setQuickTools(btns);
    AU3D.setControlsVisible(subMode === "walk");
  }

  function paintHint() {
    if (!view) return;
    var hint = "Tap the floor to place furniture, or drag a piece to move it! Switch to Orbit to spin the room.";
    if (subMode === "look") hint = "Drag to orbit your 3D house! Tap Place to decorate, or Walk to stroll inside.";
    if (subMode === "walk") hint = "Use the thumbstick or WASD + SPACE / JUMP to explore inside your house!";
    if (catId === "guests" && subMode !== "walk") hint = "Tap people to invite them inside your house!";
    if (tool === "erase" && catId === "stuff" && subMode === "place") hint = "Tap any furniture item on the floor to remove it.";
    view.hint.textContent = hint;
  }

  function sync3D() {
    if (!active || !window.AU3D) return;
    ensure();
    var pop = lastPopKey;
    lastPopKey = null;
    AU3D.whenReady(function (eng) {
      if (!active) return;
      eng.showHouse(draft, store.data().avatars, {
        walk: subMode === "walk",
        place: subMode === "place",
        selectedItem: selected,
        popKey: pop,
        onFloor: handleFloor
      });
    });
  }

  function paintOptions() {
    if (catId === "style") {
      ui.fillPicks(view.opts, cat.houseStyles, function (item) { return draft.style === item.id; }, function (item) {
        draft.style = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "wall") {
      ui.fillPicks(view.opts, cat.walls, function (item) { return draft.wall === item.id; }, function (item) {
        draft.wall = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "trim") {
      ui.fillPicks(view.opts, cat.trims, function (item) { return draft.trim === item.id; }, function (item) {
        draft.trim = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "guests") {
      var avatars = store.data().avatars;
      if (!avatars.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a person first."));
        return;
      }
      var people = avatars.map(function (a) { return { id: a.id, label: a.name }; });
      ui.fillPicks(view.opts, people, function (item) { return guestOn(item.id); }, function (item) {
        deleteArmed = false;
        if (guestOn(item.id)) {
          draft.guests = draft.guests.filter(function (g) { return g !== item.id; });
        } else if (draft.guests.length < 4) {
          draft.guests.push(item.id);
        } else {
          view.hint.textContent = "Four people fit in a house. Tap one to swap.";
        }
        paint();
      });
      return;
    }
    var things = cat.furniture.slice();
    things.push({ id: "erase", label: "🗑️ Erase" });
    ui.fillPicks(view.opts, things, function (item) { return tool === item.id; }, function (item) {
      tool = item.id;
      if (subMode === "look") subMode = "place";
      deleteArmed = false;
      paint();
    });
  }

  function paint() {
    if (!view) return;
    ensure();
    if (!draft.items) draft.items = [];
    if (!draft.guests) draft.guests = [];
    view.name.value = draft.name || "";
    paintHint();
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    paintOptions();
    ui.fillCards(view.gallery, store.data().houses, draft.id, function (item) {
      return draw.houseSvg(item, store.data().avatars, item.name);
    }, function (item) { return item.name; }, function (item) {
      draft = store.clone(item);
      selected = null;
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
    view.name.placeholder = "House name";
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
      var saved = store.saveHouse(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("save");
      var eng = window.AU3D && AU3D.engine();
      if (eng) eng.sparkleAt(0, 1.4, 0, 20);
      paint();
    });

    view.fresh.addEventListener("click", function () {
      draft = cat.blankHouse();
      selected = null;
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
      store.removeHouse(draft.id);
      draft = null;
      selected = null;
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("erase");
      paint();
    });

    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        selected = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view) paint(); });
    paint();
  }

  window.AUHouses = {
    mount: mount,
    activate: function () {
      active = true;
      subMode = "place";
      paint();
    },
    deactivate: function () {
      active = false;
      subMode = "look";
    }
  };
})();
