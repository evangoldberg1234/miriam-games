/* Player profiles with local selfies, 3D avatar snapshot, and Face ID + PIN lock. */
(function () {
  var store = window.AUStore;
  var cat = window.AUCatalog;
  var draw = window.AUDraw;
  var ui = window.AUUI;

  var open = false;
  var mode = "list";
  var editingNew = false;
  var deleteArmed = false;
  var sheet = null;
  var btn = null;

  function themeOf(id) {
    return cat.byId(cat.themes, id) || cat.themes[0];
  }

  function badgeOf(id) {
    return cat.byId(cat.badges, id) || cat.badges[0];
  }

  function faceWho(profile) {
    var look = draw.portraitLook(profile, profile.avatars || []);
    return {
      id: profile.id,
      name: profile.name,
      lock: profile.lock,
      profile: true,
      skin: look.skin,
      hair: look.hair,
      hairColor: look.hairColor,
      eyes: look.eyes,
      outfit: look.outfit,
      outfitColor: look.outfitColor,
      hat: look.hat,
      pet: look.pet
    };
  }

  function fillPortrait(node, profile, avatars) {
    while (node.firstChild) node.removeChild(node.firstChild);
    if (profile && profile.portrait === "selfie" && profile.selfie) {
      var img = document.createElement("img");
      img.className = "au-selfie";
      img.alt = "";
      img.src = profile.selfie;
      node.appendChild(img);
      return;
    }
    node.innerHTML = draw.portraitSvg(profile, avatars || []);
  }

  function paintBtn() {
    if (!btn) return;
    var profile = store.profile();
    var theme = themeOf(profile.theme);
    var face = btn.querySelector(".au-profile-face");
    var label = btn.querySelector(".au-profile-label");
    if (!face || !label) {
      btn.textContent = "";
      face = document.createElement("span");
      face.className = "au-profile-face";
      face.setAttribute("aria-hidden", "true");
      label = document.createElement("span");
      label.className = "au-profile-label";
      btn.appendChild(face);
      btn.appendChild(label);
    }
    label.textContent = profile.name;
    fillPortrait(face, profile, profile.avatars);
    btn.style.background = theme.color;
    btn.style.color = theme.ink;
    btn.setAttribute("aria-label", "Profiles, " + profile.name);
  }

  function closeSheet() {
    if (window.AUSelfie) AUSelfie.close();
    if (sheet && sheet.parentNode) sheet.parentNode.removeChild(sheet);
    sheet = null;
    open = false;
    mode = "list";
    editingNew = false;
    deleteArmed = false;
  }

  function stat(count, label) {
    var node = ui.el("p", "au-stat");
    node.appendChild(ui.el("span", "au-stat-num", String(count)));
    node.appendChild(ui.el("span", "au-stat-label", label));
    return node;
  }

  function creationLine(label, list) {
    var names = [];
    var i;
    for (i = 0; i < list.length && i < 8; i++) names.push(list[i].name);
    var text = names.length ? names.join(", ") : "None yet";
    if (list.length > 8) text += "…";
    return ui.el("p", "au-profile-line", label + ": " + text);
  }

  function choose(profile) {
    function go() {
      store.switchProfile(profile.id);
      mode = "list";
      paint();
    }
    if (window.AUFace && AUFace.isLocked(profile) && !AUFace.isOpen(profile.id)) {
      AUFace.unlock(faceWho(profile)).then(function (ok) {
        if (ok) go();
      });
      return;
    }
    go();
  }

  function card(profile, isOn) {
    var theme = themeOf(profile.theme);
    var badge = badgeOf(profile.badge);
    var counts = store.stats(profile);
    var node = ui.el("article", "au-profile-card" + (isOn ? " is-on" : ""));
    var top = ui.el("div", "au-profile-top");
    var art = ui.el("div", "au-profile-art");
    fillPortrait(art, profile, profile.avatars);
    top.appendChild(art);
    var copy = ui.el("div", "au-profile-copy");
    copy.appendChild(ui.el("h3", "au-profile-name", profile.name));
    copy.appendChild(ui.el("p", "au-profile-bio", profile.bio || "No tagline yet"));
    copy.appendChild(ui.el("p", "au-profile-line", "Pretend " + store.formatWorldNumber(profile.worldNumber)));
    var pill = ui.el("p", "au-profile-pill", badge.label);
    pill.style.background = theme.color;
    pill.style.color = theme.ink;
    copy.appendChild(pill);
    if (profile.lock && profile.lock.on) copy.appendChild(ui.el("p", "au-profile-lock", "🔒 Face ID on"));
    top.appendChild(copy);
    node.appendChild(top);
    if (isOn) {
      var row = ui.el("div", "au-stat-row");
      row.appendChild(stat(counts.avatars, "People"));
      row.appendChild(stat(counts.houses, "Houses"));
      row.appendChild(stat(counts.planets, "Planets"));
      row.appendChild(stat(counts.games, "Games"));
      node.appendChild(row);
      node.appendChild(creationLine("People", profile.avatars));
      node.appendChild(creationLine("Houses", profile.houses));
      node.appendChild(creationLine("Planets", profile.planets));
      node.appendChild(creationLine("Games", profile.games));
      var actions = ui.el("div", "au-actions");
      var face = ui.btn("au-btn au-face", profile.lock && profile.lock.on ? "🔒 Face ID on" : "🔒 Set up Face ID");
      face.addEventListener("click", function () {
        var who = faceWho(store.profile());
        if (!window.AUFace) return;
        if (AUFace.isLocked(who) && !AUFace.isOpen(who.id)) {
          AUFace.unlock(who).then(function (ok) {
            if (ok) AUFace.settings(faceWho(store.profile())).then(paint);
          });
          return;
        }
        AUFace.settings(who).then(paint);
      });
      var call = ui.btn("au-btn", "📞 Call");
      call.addEventListener("click", function () {
        if (window.AUPhone) AUPhone.call(store.profile());
      });
      actions.appendChild(face);
      actions.appendChild(call);
      node.appendChild(actions);
    } else {
      var actionsOther = ui.el("div", "au-actions");
      var use = ui.btn("au-btn au-btn-main", "Switch to " + profile.name);
      use.addEventListener("click", function () { choose(profile); });
      var callOther = ui.btn("au-btn", "📞 Call");
      callOther.addEventListener("click", function () {
        if (window.AUPhone) AUPhone.call(profile);
      });
      actionsOther.appendChild(use);
      actionsOther.appendChild(callOther);
      node.appendChild(actionsOther);
    }
    return node;
  }

  function paintList(body, bar) {
    var active = store.profile();
    var all = store.profiles();
    ui.clear(body);
    ui.clear(bar);
    body.appendChild(ui.el("h2", "au-modal-title", "Profiles"));
    body.appendChild(ui.el("p", "au-modal-copy", "Each profile keeps its own 3D people, houses, planets, games, and scores on this iPad."));
    var i;
    for (i = 0; i < all.length; i++) body.appendChild(card(all[i], all[i].id === active.id));
    var edit = ui.btn("au-btn au-btn-main", "Edit");
    var fresh = ui.btn("au-btn", "New");
    var close = ui.btn("au-btn", "Close");
    edit.addEventListener("click", function () {
      mode = "edit";
      editingNew = false;
      deleteArmed = false;
      paint();
    });
    fresh.addEventListener("click", function () {
      mode = "edit";
      editingNew = true;
      deleteArmed = false;
      paint();
    });
    close.addEventListener("click", closeSheet);
    bar.appendChild(edit);
    bar.appendChild(fresh);
    bar.appendChild(close);
  }

  function paintEdit(body, bar) {
    var current = editingNew ? {
      name: "",
      bio: "",
      badge: "heart",
      theme: "rose",
      portrait: "preset-star",
      avatars: []
    } : store.profile();
    var chosen = {
      portrait: current.portrait,
      badge: current.badge,
      theme: current.theme,
      selfie: current.selfie || ""
    };
    ui.clear(body);
    ui.clear(bar);
    body.appendChild(ui.el("h2", "au-modal-title", editingNew ? "New profile" : "Edit profile"));
    var preview = ui.el("div", "au-profile-art");
    var name = ui.el("input", "au-name");
    name.type = "text";
    name.maxLength = 18;
    name.placeholder = "Name";
    name.setAttribute("aria-label", "Profile name");
    name.autocomplete = "off";
    name.value = current.name || "";
    var bio = ui.el("input", "au-name");
    bio.type = "text";
    bio.maxLength = 48;
    bio.placeholder = "Tagline";
    bio.setAttribute("aria-label", "Tagline");
    bio.autocomplete = "off";
    bio.value = current.bio || "";

    function paintPreview() {
      fillPortrait(preview, {
        portrait: chosen.portrait,
        selfie: chosen.selfie,
        name: name.value || "Friend"
      }, editingNew ? [] : store.profile().avatars);
    }

    function takeSelfie() {
      if (!window.AUSelfie) return;
      AUSelfie.open({
        onDone: function (url) {
          if (!url) return;
          chosen.selfie = url;
          chosen.portrait = "selfie";
          paintPicks();
          paintPreview();
          paintSelfieTools();
        }
      });
    }

    function snap3DAvatar() {
      var eng = window.AUWorld3D;
      if (!eng || !eng.snapshotAvatar) return;
      var look = draw.portraitLook(
        { portrait: chosen.portrait },
        editingNew ? [] : store.profile().avatars
      );
      var url = eng.snapshotAvatar(look, 256);
      if (url && (!window.AUSelfie || AUSelfie.isSelfieUrl(url))) {
        chosen.selfie = url;
        chosen.portrait = "selfie";
        if (window.AUSfx) window.AUSfx.play("pop");
        paintPicks();
        paintPreview();
        paintSelfieTools();
      }
    }

    var portraits = ui.el("div", "au-row");
    var badgeRow = ui.el("div", "au-row");
    var themeRow = ui.el("div", "au-row");
    function addPick(row, id, label, swatch, group) {
      var on = chosen[group] === id;
      var pick = ui.btn("au-pick" + (on ? " is-on" : ""));
      pick.setAttribute("aria-pressed", on ? "true" : "false");
      pick.setAttribute("aria-label", label);
      if (swatch) {
        var chip = ui.el("span", "au-swatch");
        chip.style.background = swatch;
        pick.appendChild(chip);
      }
      pick.appendChild(ui.el("span", "au-pick-label", label));
      pick.addEventListener("click", function () {
        chosen[group] = id;
        paintPicks();
        paintPreview();
        if (group === "portrait") paintSelfieTools();
      });
      row.appendChild(pick);
    }
    function paintPicks() {
      ui.clear(portraits);
      ui.clear(badgeRow);
      ui.clear(themeRow);
      var i;
      for (i = 0; i < cat.presets.length; i++) addPick(portraits, cat.presets[i].id, cat.presets[i].label, null, "portrait");
      var people = editingNew ? [] : store.profile().avatars;
      for (i = 0; i < people.length; i++) addPick(portraits, people[i].id, people[i].name, null, "portrait");
      for (i = 0; i < cat.badges.length; i++) addPick(badgeRow, cat.badges[i].id, cat.badges[i].label, null, "badge");
      for (i = 0; i < cat.themes.length; i++) addPick(themeRow, cat.themes[i].id, cat.themes[i].label, cat.themes[i].color, "theme");
    }

    body.appendChild(preview);
    body.appendChild(name);
    body.appendChild(bio);
    var worldNum = ui.el("input", "au-name");
    worldNum.type = "text";
    worldNum.inputMode = "numeric";
    worldNum.maxLength = 4;
    worldNum.placeholder = "303";
    worldNum.setAttribute("aria-label", "Pretend World Number, not a real phone");
    worldNum.autocomplete = "off";
    worldNum.value = editingNew ? "" : (current.worldNumber || "");
    body.appendChild(ui.el("p", "au-profile-kicker", "Pretend number (shown as WORLD-303, not a real phone)"));
    body.appendChild(worldNum);

    var selfieTools = ui.el("div", "au-actions au-selfie-tools");
    function paintSelfieTools() {
      ui.clear(selfieTools);
      var take = ui.btn("au-btn", chosen.selfie ? "📸 Retake Selfie" : "📸 Take Selfie");
      take.addEventListener("click", takeSelfie);
      selfieTools.appendChild(take);

      var snap3d = ui.btn("au-btn", "✨ 3D Snapshot");
      snap3d.addEventListener("click", snap3DAvatar);
      selfieTools.appendChild(snap3d);

      if (!chosen.selfie) return;
      var use = ui.btn("au-btn" + (chosen.portrait === "selfie" ? " au-btn-main" : ""), "Use photo");
      use.addEventListener("click", function () {
        chosen.portrait = "selfie";
        paintPicks();
        paintPreview();
        paintSelfieTools();
      });
      var drop = ui.btn("au-btn au-btn-quiet", "Remove photo");
      drop.addEventListener("click", function () {
        chosen.selfie = "";
        if (chosen.portrait === "selfie") chosen.portrait = "preset-star";
        paintPicks();
        paintPreview();
        paintSelfieTools();
      });
      selfieTools.appendChild(use);
      selfieTools.appendChild(drop);
    }

    body.appendChild(ui.el("p", "au-profile-kicker", "Portrait"));
    body.appendChild(selfieTools);
    body.appendChild(portraits);
    body.appendChild(ui.el("p", "au-profile-kicker", "Badge"));
    body.appendChild(badgeRow);
    body.appendChild(ui.el("p", "au-profile-kicker", "Theme Color"));
    body.appendChild(themeRow);
    paintPicks();
    paintPreview();
    paintSelfieTools();
    name.addEventListener("input", paintPreview);

    var save = ui.btn("au-btn au-btn-main", "Save");
    var back = ui.btn("au-btn", "Back");
    save.addEventListener("click", function () {
      var fields = {
        name: name.value,
        bio: bio.value,
        badge: chosen.badge,
        theme: chosen.theme,
        portrait: chosen.portrait,
        selfie: chosen.selfie || "",
        worldNumber: worldNum.value
      };
      if (editingNew) store.createProfile(fields);
      else store.updateProfile(fields);
      if (window.AUSfx) window.AUSfx.play("save");
      mode = "list";
      editingNew = false;
      deleteArmed = false;
      paint();
    });
    back.addEventListener("click", function () {
      mode = "list";
      editingNew = false;
      deleteArmed = false;
      paint();
    });
    bar.appendChild(save);
    bar.appendChild(back);
    if (!editingNew && store.profiles().length > 1) {
      var del = ui.btn("au-btn au-btn-quiet", deleteArmed ? "Sure?" : "Delete");
      del.addEventListener("click", function () {
        if (!deleteArmed) {
          deleteArmed = true;
          del.textContent = "Sure?";
          return;
        }
        store.removeProfile(store.profile().id);
        deleteArmed = false;
        mode = "list";
        paint();
      });
      bar.appendChild(del);
    }
  }

  function paint() {
    paintBtn();
    if (!open || !sheet) return;
    var body = sheet.querySelector(".au-profile-body");
    var bar = sheet.querySelector(".au-modal-bar");
    if (mode === "edit") paintEdit(body, bar);
    else paintList(body, bar);
  }

  function openSheet() {
    if (sheet) return;
    if (window.AUSfx) window.AUSfx.play("tap");
    mode = "list";
    editingNew = false;
    deleteArmed = false;
    sheet = document.createElement("div");
    sheet.className = "au-modal au-profile-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", "Profiles");
    var body = ui.el("div", "au-modal-body au-profile-body");
    var bar = ui.el("div", "au-modal-bar");
    sheet.appendChild(body);
    sheet.appendChild(bar);
    document.body.appendChild(sheet);
    open = true;
    paint();
  }

  function mount() {
    btn = document.getElementById("profile-switch");
    if (!btn) return;
    btn.addEventListener("click", function () {
      if (open) closeSheet();
      else openSheet();
    });
    store.subscribe(function () { if (!open) paintBtn(); });
    if (store.onSwitch) store.onSwitch(function () { if (!open) paintBtn(); });
    paintBtn();
  }

  window.AUProfiles = { mount: mount, open: openSheet };
})();
