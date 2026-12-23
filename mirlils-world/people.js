/* People: 3D Avatar, Haircut, Clothing & Sliding Color Palette Studio with Face ID lock. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "skin", label: "Skin" },
    { id: "hair", label: "💇 Haircut" },
    { id: "clothing", label: "👗 Clothing" },
    { id: "eyes", label: "Eyes" },
    { id: "pet", label: "Pet" }
  ];

  var HAIR_SUBS = [
    { id: "cut", label: "Base Cut" },
    { id: "trim", label: "Trim & Volume" },
    { id: "color", label: "Hair Color" },
    { id: "highlight", label: "Highlights" }
  ];

  var CLOTH_SUBS = [
    { id: "outfit", label: "Full Outfit" },
    { id: "top", label: "Tops" },
    { id: "bottom", label: "Bottoms" },
    { id: "jacket", label: "Jackets" },
    { id: "shoes", label: "Shoes" },
    { id: "hat", label: "Hats & Acc" }
  ];

  var EMOTES = [
    { id: "wave", label: "👋 Wave" },
    { id: "spin", label: "🌀 Spin" },
    { id: "jump", label: "⬆️ Jump" },
    { id: "dance", label: "💃 Dance" }
  ];

  var draft = null;
  var catId = "skin";
  var hairSub = "cut";
  var clothSub = "outfit";
  var deleteArmed = false;
  var view = null;
  var studioBox = null;
  var active = false;
  var liveRaf = 0;

  function faceOn(item) {
    return window.AUFace && AUFace.isLocked(item);
  }

  function ensure() {
    if (draft) return;
    var data = store.data();
    var i;
    for (i = 0; i < data.avatars.length; i++) {
      if (!faceOn(data.avatars[i]) || AUFace.isOpen(data.avatars[i].id)) {
        draft = store.clone(data.avatars[i]);
        return;
      }
    }
    draft = cat.blankAvatar();
  }

  function openProfile(item) {
    function apply() {
      draft = store.clone(item);
      deleteArmed = false;
      paint(true);
    }
    if (!faceOn(item) || AUFace.isOpen(item.id)) {
      apply();
      return;
    }
    AUFace.unlock(item).then(function (ok) {
      if (ok) apply();
    });
  }

  function paintTools() {
    if (!active || !window.AU3D) return;
    var btns = [];
    var quickHair = ui.btn("au-tool-pill" + (catId === "hair" ? " is-on" : ""), "💇 Haircut");
    quickHair.addEventListener("click", function () {
      catId = "hair";
      paint(false);
    });
    btns.push(quickHair);

    var quickCloth = ui.btn("au-tool-pill" + (catId === "clothing" ? " is-on" : ""), "👗 Outfit");
    quickCloth.addEventListener("click", function () {
      catId = "clothing";
      paint(false);
    });
    btns.push(quickCloth);

    var i;
    for (i = 0; i < EMOTES.length; i++) {
      (function (em) {
        var b = ui.btn("au-tool-pill", em.label);
        b.addEventListener("click", function () {
          var eng = AU3D.engine();
          if (eng) eng.playEmote(em.id);
        });
        btns.push(b);
      })(EMOTES[i]);
    }
    AU3D.setQuickTools(btns);
    AU3D.setControlsVisible(false);
  }

  function sync3D(sparkle, fast) {
    if (!active || !window.AU3D) return;
    ensure();
    AU3D.whenReady(function (eng) {
      if (!active) return;
      if (fast && eng.updateAvatarStudio) {
        eng.updateAvatarStudio(draft, { sparkle: !!sparkle });
      } else {
        eng.showAvatarStudio(draft, { sparkle: !!sparkle });
      }
    });
  }

  /* Throttled live update while sliding a finger across the color palette or trim slider. */
  function queueLive3D() {
    if (liveRaf) return;
    var schedule = window.requestAnimationFrame || function (fn) { return window.setTimeout(fn, 16); };
    liveRaf = schedule(function () {
      liveRaf = 0;
      sync3D(false, true);
    });
  }

  function mountPalette(target, opts) {
    if (!window.AUPalette || !window.AUPalette.mountPicker) {
      ui.fillPicks(target, opts.presets || [], function (item) {
        return opts.value === item.id;
      }, function (item) {
        opts.onChange(item.id, item.color);
      });
      return null;
    }
    return window.AUPalette.mountPicker(target, opts);
  }

  function renderSubTabs(parent, items, current, onPick) {
    var row = ui.el("div", "au-row au-subcats");
    var i;
    for (i = 0; i < items.length; i++) {
      (function (item) {
        var on = item.id === current;
        var b = ui.btn("au-pick au-subcat" + (on ? " is-on" : ""), item.label);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("tap");
          onPick(item.id);
        });
        row.appendChild(b);
      })(items[i]);
    }
    parent.appendChild(row);
  }

  function addSliderRow(parent, label, min, max, step, val, format, onInput) {
    var wrap = elSliderRow(label, min, max, step, val, format, onInput);
    parent.appendChild(wrap);
  }

  function elSliderRow(label, min, max, step, val, format, onInput) {
    var row = ui.el("div", "au-slider-row");
    var head = ui.el("div", "au-slider-head");
    var lbl = ui.el("span", "au-slider-label", label);
    var readout = ui.el("span", "au-slider-val", format(val));
    head.appendChild(lbl);
    head.appendChild(readout);

    var input = document.createElement("input");
    input.type = "range";
    input.className = "au-range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(val);
    input.setAttribute("aria-label", label);
    input.addEventListener("input", function () {
      var num = Number(input.value);
      readout.textContent = format(num);
      onInput(num);
    });

    row.appendChild(head);
    row.appendChild(input);
    return { row: row, input: input, readout: readout }.row;
  }

  function renderSkinStudio() {
    var wrap = ui.el("div", "au-studio-block");
    mountPalette(wrap, {
      role: "skin",
      label: "Skin Tone",
      presets: cat.skins,
      value: draft.skin || "peach",
      fallback: "#fdc9a3",
      defaultCustomOpen: false,
      onChange: function (val) {
        draft.skin = val;
        deleteArmed = false;
        queueLive3D();
      }
    });
    studioBox.appendChild(wrap);
  }

  function renderHairStudio() {
    renderSubTabs(studioBox, HAIR_SUBS, hairSub, function (id) {
      hairSub = id;
      paint(false);
    });

    if (hairSub === "cut") {
      var cutRow = ui.el("div", "au-row au-opts");
      ui.fillPicks(cutRow, cat.hairs, function (item) {
        return (draft.hair || "bob") === item.id;
      }, function (item) {
        draft.hair = item.id;
        deleteArmed = false;
        paint(true);
      });
      studioBox.appendChild(cutRow);

      var bangsWrap = ui.el("div", "au-row au-opts");
      ui.fillPicks(bangsWrap, cat.bangs || [], function (item) {
        return (draft.bangs || "none") === item.id;
      }, function (item) {
        draft.bangs = item.id;
        deleteArmed = false;
        paint(true);
      });
      studioBox.appendChild(bangsWrap);
      return;
    }

    if (hairSub === "trim") {
      var curLen = Math.max(0.5, Math.min(1.4, Number(draft.hairLength) || 1));
      var curVol = Math.max(0.75, Math.min(1.35, Number(draft.hairVolume) || 1));

      var quickRow = ui.el("div", "au-row au-opts");
      var trimBtn = ui.btn("au-pick", "✂️ Trim Shorter");
      trimBtn.addEventListener("click", function () {
        if (window.AUSfx) window.AUSfx.play("pop");
        draft.hairLength = Number(Math.max(0.5, (Number(draft.hairLength) || 1) - 0.15).toFixed(2));
        paint(true);
      });
      var growBtn = ui.btn("au-pick", "📏 Grow Longer");
      growBtn.addEventListener("click", function () {
        if (window.AUSfx) window.AUSfx.play("pop");
        draft.hairLength = Number(Math.min(1.4, (Number(draft.hairLength) || 1) + 0.15).toFixed(2));
        paint(true);
      });
      var resetHair = ui.btn("au-pick", "↺ Reset Cut");
      resetHair.addEventListener("click", function () {
        if (window.AUSfx) window.AUSfx.play("tap");
        draft.hairLength = 1;
        draft.hairVolume = 1;
        draft.bangs = "none";
        paint(true);
      });
      quickRow.appendChild(trimBtn);
      quickRow.appendChild(growBtn);
      quickRow.appendChild(resetHair);
      studioBox.appendChild(quickRow);

      addSliderRow(studioBox, "Hair Length / Trim", 0.5, 1.4, 0.05, curLen, function (v) {
        if (v < 0.72) return "Short (" + Math.round(v * 100) + "%)";
        if (v > 1.15) return "Extra Long (" + Math.round(v * 100) + "%)";
        return "Medium (" + Math.round(v * 100) + "%)";
      }, function (v) {
        draft.hairLength = v;
        queueLive3D();
      });

      addSliderRow(studioBox, "Hair Volume / Fluff", 0.75, 1.35, 0.05, curVol, function (v) {
        if (v < 0.9) return "Sleek (" + Math.round(v * 100) + "%)";
        if (v > 1.15) return "Big Volume (" + Math.round(v * 100) + "%)";
        return "Natural (" + Math.round(v * 100) + "%)";
      }, function (v) {
        draft.hairVolume = v;
        queueLive3D();
      });
      return;
    }

    if (hairSub === "color") {
      var colWrap = ui.el("div", "au-studio-block");
      mountPalette(colWrap, {
        role: "hairColor",
        label: "Hair Color",
        presets: cat.hairColors,
        value: draft.hairColor || "violet",
        fallback: "#7b4bff",
        defaultCustomOpen: true,
        onChange: function (val) {
          draft.hairColor = val;
          deleteArmed = false;
          queueLive3D();
        }
      });
      studioBox.appendChild(colWrap);
      return;
    }

    // Highlights / streaks
    var topClear = ui.el("div", "au-row au-opts");
    var noHi = ui.btn("au-pick" + (!draft.hairHighlight ? " is-on" : ""), "No Highlights");
    noHi.setAttribute("aria-pressed", !draft.hairHighlight ? "true" : "false");
    noHi.addEventListener("click", function () {
      if (window.AUSfx) window.AUSfx.play("tap");
      draft.hairHighlight = "";
      paint(true);
    });
    topClear.appendChild(noHi);
    studioBox.appendChild(topClear);

    var hiWrap = ui.el("div", "au-studio-block");
    mountPalette(hiWrap, {
      role: "hairHighlight",
      label: "Highlights / Streaks",
      presets: cat.hairColors,
      value: draft.hairHighlight || "pink",
      fallback: "#ff6ec7",
      defaultCustomOpen: false,
      onChange: function (val) {
        draft.hairHighlight = val;
        deleteArmed = false;
        queueLive3D();
      }
    });
    studioBox.appendChild(hiWrap);
  }

  function renderClothingStudio() {
    renderSubTabs(studioBox, CLOTH_SUBS, clothSub, function (id) {
      clothSub = id;
      paint(false);
    });

    var styleList = cat.outfits;
    var styleField = "outfit";
    var colorField = "outfitColor";
    var colorLabel = "Outfit Color";
    var colorFallback = "#ff5d8f";

    if (clothSub === "top") {
      styleList = cat.tops || [];
      styleField = "top";
      colorField = "topColor";
      colorLabel = "Top Color";
      colorFallback = "#ff5d8f";
    } else if (clothSub === "bottom") {
      styleList = cat.bottoms || [];
      styleField = "bottom";
      colorField = "bottomColor";
      colorLabel = "Bottom Color";
      colorFallback = "#3d7eff";
    } else if (clothSub === "jacket") {
      styleList = cat.jackets || [];
      styleField = "jacket";
      colorField = "jacketColor";
      colorLabel = "Jacket Color";
      colorFallback = "#273b7a";
    } else if (clothSub === "shoes") {
      styleList = cat.shoes || [];
      styleField = "shoeStyle";
      colorField = "shoeColor";
      colorLabel = "Shoe Color";
      colorFallback = "#2c225a";
    } else if (clothSub === "hat") {
      styleList = cat.hats || [];
      styleField = "hat";
      colorField = "hatColor";
      colorLabel = "Hat / Accessory Color";
      colorFallback = "#ff5d8f";
    }

    var pickRow = ui.el("div", "au-row au-opts");
    ui.fillPicks(pickRow, styleList, function (item) {
      var cur = draft[styleField] || (styleField === "outfit" ? "dress" : styleField === "shoeStyle" ? "sneakers" : "none");
      return cur === item.id;
    }, function (item) {
      draft[styleField] = item.id;
      if (styleField === "outfit") {
        // Selecting a full outfit switches off separate top/bottom overrides
        draft.top = "none";
        draft.bottom = "none";
      }
      deleteArmed = false;
      paint(true);
    });
    studioBox.appendChild(pickRow);

    var palWrap = ui.el("div", "au-studio-block");
    mountPalette(palWrap, {
      role: "cloth-" + clothSub,
      label: colorLabel,
      presets: cat.clothColors,
      value: draft[colorField] || draft.outfitColor || colorFallback,
      fallback: colorFallback,
      defaultCustomOpen: false,
      onChange: function (val) {
        draft[colorField] = val;
        if (clothSub === "top" && (!draft.top || draft.top === "none")) draft.top = "tee";
        if (clothSub === "bottom" && (!draft.bottom || draft.bottom === "none")) draft.bottom = "jeans";
        deleteArmed = false;
        queueLive3D();
      }
    });
    studioBox.appendChild(palWrap);
  }

  function renderStudio() {
    ui.clear(studioBox);
    if (catId === "skin") {
      renderSkinStudio();
      return;
    }
    if (catId === "hair") {
      renderHairStudio();
      return;
    }
    if (catId === "clothing") {
      renderClothingStudio();
      return;
    }
    if (catId === "eyes") {
      var eyesRow = ui.el("div", "au-row au-opts");
      ui.fillPicks(eyesRow, cat.eyes, function (item) { return draft.eyes === item.id; }, function (item) {
        draft.eyes = item.id;
        deleteArmed = false;
        paint(true);
      });
      studioBox.appendChild(eyesRow);
      return;
    }
    var petsRow = ui.el("div", "au-row au-opts");
    ui.fillPicks(petsRow, cat.pets, function (item) { return draft.pet === item.id; }, function (item) {
      draft.pet = item.id;
      deleteArmed = false;
      paint(true);
    });
    studioBox.appendChild(petsRow);
  }

  function hintText() {
    if (catId === "hair") return "Haircut Studio: pick a cut, trim length & volume, add highlights, and slide any custom color!";
    if (catId === "clothing") return "Clothing Studio: mix outfits, tops, bottoms, jackets, shoes & hats with custom colors!";
    if (catId === "skin") return "Slide your finger across the Custom Slider for any skin tone and tap + Save Color!";
    return "Drag to spin your 3D character! Pick a look, try an emote, and save.";
  }

  function paint(sparkle) {
    if (!view) return;
    ensure();
    view.hint.textContent = hintText();
    view.name.value = draft.name || "";
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint(false);
    });
    renderStudio();
    ui.fillCards(view.gallery, store.data().avatars, draft.id, function (item) {
      return draw.avatarSvg(item, item.name);
    }, function (item) { return item.name; }, openProfile, function (item) {
      return faceOn(item) ? "🔒" : "";
    });
    view.del.textContent = deleteArmed ? "Sure?" : "Delete";
    view.del.disabled = !draft.id;
    var saved = draft.id ? store.avatar(draft.id) : null;
    view.face.textContent = saved && saved.lock && saved.lock.on ? "🔒 Face ID on" : "🔒 Face ID";
    if (active) {
      paintTools();
      sync3D(sparkle, false);
    }
  }

  function mount(root) {
    view = ui.editor(root);
    // Replace flat opts row with flexible studio container
    studioBox = ui.el("div", "au-studio-box");
    view.opts.parentNode.replaceChild(studioBox, view.opts);
    view.name.placeholder = "Person name";
    view.name.addEventListener("input", function () {
      draft.name = view.name.value;
      deleteArmed = false;
    });
    view.face = ui.btn("au-btn au-face", "🔒 Face ID");
    view.save = ui.btn("au-btn au-btn-main", "Save");
    view.fresh = ui.btn("au-btn", "New");
    view.del = ui.btn("au-btn au-btn-quiet", "Delete");
    view.actions.appendChild(view.face);
    view.actions.appendChild(view.save);
    view.actions.appendChild(view.fresh);
    view.actions.appendChild(view.del);

    view.face.addEventListener("click", function () {
      if (!draft.id) {
        view.hint.textContent = "Save this person first, then Face ID can lock them.";
        return;
      }
      var current = store.avatar(draft.id);
      if (faceOn(current) && !AUFace.isOpen(current.id)) {
        openProfile(current);
        return;
      }
      AUFace.settings(current).then(function () {
        var fresh = store.avatar(draft.id);
        if (fresh) draft = store.clone(fresh);
        deleteArmed = false;
        paint(false);
      });
    });

    view.save.addEventListener("click", function () {
      draft.name = view.name.value.replace(/^\s+|\s+$/g, "");
      var saved = store.saveAvatar(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("save");
      paint(true);
    });

    view.fresh.addEventListener("click", function () {
      draft = cat.blankAvatar();
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("tap");
      paint(true);
      view.name.focus();
    });

    view.del.addEventListener("click", function () {
      if (!draft.id) return;
      if (!deleteArmed) {
        deleteArmed = true;
        view.del.textContent = "Sure?";
        return;
      }
      var id = draft.id;
      if (window.AUFace) AUFace.forget(id);
      store.removeAvatar(id);
      draft = null;
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("erase");
      paint(false);
    });

    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view) paint(false); });
    paint(false);
  }

  function openStudio(section, subSection, patch) {
    ensure();
    if (section) catId = section;
    if (section === "hair" && subSection) hairSub = subSection;
    if (section === "clothing" && subSection) clothSub = subSection;
    if (patch && typeof patch === "object") {
      var k;
      for (k in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, k)) {
          draft[k] = patch[k];
        }
      }
    }
    if (window.AUApp && window.AUApp.show) window.AUApp.show("people");
    paint(true);
  }

  window.AUPeople = {
    mount: mount,
    openStudio: openStudio,
    openAvatar: openProfile,
    activate: function () {
      active = true;
      paint(false);
    },
    deactivate: function () {
      active = false;
    },
    currentDraft: function () {
      ensure();
      return draft;
    }
  };
})();
