/* Mirlil's World full-screen 3D shell. Coordinates the 4 modes, collapsible drawer, and audio toggle. */
(function () {
  var tabs = [
    { id: "people", mod: function () { return window.AUPeople; } },
    { id: "houses", mod: function () { return window.AUHouses; } },
    { id: "planets", mod: function () { return window.AUPlanets; } },
    { id: "skits", mod: function () { return window.AUSkits; } },
    { id: "games", mod: function () { return window.AUGames; } }
  ];

  var currentId = "";
  var drawer = document.getElementById("au-drawer");
  var drawerToggle = document.getElementById("au-drawer-toggle");
  var sfxBtn = document.getElementById("sfx-toggle");
  var styleBtn = document.getElementById("style-mode-toggle");
  var drawerOpen = true;

  function setDrawerOpen(open) {
    drawerOpen = !!open;
    if (drawer) {
      drawer.classList.toggle("is-collapsed", !drawerOpen);
    }
    if (drawerToggle) {
      drawerToggle.textContent = drawerOpen ? "▼ Hide Panel" : "▲ Customize";
      drawerToggle.setAttribute("aria-expanded", drawerOpen ? "true" : "false");
    }
    if (window.AUWorld3D && window.AUWorld3D.setDrawerOpen) {
      window.AUWorld3D.setDrawerOpen(drawerOpen);
    }
  }

  function paintSfxBtn() {
    if (!sfxBtn || !window.AUSfx) return;
    var muted = window.AUSfx.isMuted();
    sfxBtn.textContent = muted ? "🔇" : "🔊";
    sfxBtn.setAttribute("aria-label", muted ? "Unmute sound effects" : "Mute sound effects");
    sfxBtn.setAttribute("aria-pressed", muted ? "true" : "false");
  }

  function currentStyleName() {
    if (window.AUWorld3D && window.AUWorld3D.getRenderStyle) {
      return window.AUWorld3D.getRenderStyle();
    }
    try {
      var saved = window.localStorage.getItem("au_render_style");
      if (saved === "classic" || saved === "realistic") return saved;
    } catch (err) { /* ignore */ }
    return "realistic";
  }

  function paintStyleBtn(style) {
    if (!styleBtn) return;
    var real = (style || currentStyleName()) !== "classic";
    styleBtn.classList.toggle("is-classic", !real);
    styleBtn.setAttribute("aria-pressed", real ? "true" : "false");
    styleBtn.setAttribute("aria-label", real ? "Realistic 3D mode on. Tap for Classic stylized look." : "Classic stylized mode on. Tap for Realistic 3D look.");
    styleBtn.innerHTML = (real ? "✨" : "🎨") + ' <span class="au-pill-txt">' + (real ? "Realistic" : "Classic") + "</span>";
  }

  function show(id) {
    if (currentId === id) return;
    var i;
    for (i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      var on = t.id === id;
      var panel = document.getElementById("panel-" + t.id);
      var tab = document.getElementById("tab-" + t.id);
      if (panel) panel.hidden = !on;
      if (tab) {
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      }
      var m = t.mod();
      if (!on && m && m.deactivate) m.deactivate();
    }
    currentId = id;
    setDrawerOpen(true);
    for (i = 0; i < tabs.length; i++) {
      if (tabs[i].id === id) {
        var activeMod = tabs[i].mod();
        if (activeMod && activeMod.activate) activeMod.activate();
      }
    }
    if (window.AUUI) AUUI.fit();
  }

  function setDrawerHidden(hidden) {
    if (drawer) drawer.hidden = !!hidden;
    if (window.AUWorld3D && window.AUWorld3D.setDrawerOpen) {
      window.AUWorld3D.setDrawerOpen(!hidden && drawerOpen);
    }
  }

  window.AUApp = {
    show: show,
    setDrawerOpen: setDrawerOpen,
    setDrawerHidden: setDrawerHidden,
    isDrawerOpen: function () { return drawerOpen; }
  };

  if (window.AU3D && AU3D.mountControls) AU3D.mountControls();
  AUPeople.mount(document.getElementById("panel-people"));
  AUHouses.mount(document.getElementById("panel-houses"));
  AUPlanets.mount(document.getElementById("panel-planets"));
  if (window.AUSkits) AUSkits.mount(document.getElementById("panel-skits"));
  AUGames.mount(document.getElementById("panel-games"));
  if (window.AUSearch) AUSearch.mount();
  if (window.AUProfiles) AUProfiles.mount();
  if (window.AUPhone) AUPhone.mount();
  if (window.AULeader) AULeader.mount();

  if (drawerToggle) {
    drawerToggle.addEventListener("click", function () {
      if (window.AUSfx) window.AUSfx.play("tap");
      setDrawerOpen(!drawerOpen);
    });
  }

  if (sfxBtn && window.AUSfx) {
    paintSfxBtn();
    sfxBtn.addEventListener("click", function () {
      window.AUSfx.toggle();
      paintSfxBtn();
    });
  }

  if (styleBtn) {
    paintStyleBtn();
    styleBtn.addEventListener("click", function () {
      if (window.AUSfx) window.AUSfx.play("tap");
      if (window.AUWorld3D && window.AUWorld3D.toggleRenderStyle) {
        var next = window.AUWorld3D.toggleRenderStyle();
        paintStyleBtn(next);
      } else {
        try {
          var fallback = currentStyleName() === "realistic" ? "classic" : "realistic";
          window.localStorage.setItem("au_render_style", fallback);
          paintStyleBtn(fallback);
        } catch (err) { /* ignore */ }
      }
    });
    window.addEventListener("au-render-style-change", function (ev) {
      paintStyleBtn(ev && ev.detail && ev.detail.style);
    });
    window.addEventListener("au-world3d-ready", function () {
      paintStyleBtn();
    });
  }

  var n;
  for (n = 0; n < tabs.length; n++) {
    (function (id) {
      var el = document.getElementById("tab-" + id);
      if (el) {
        el.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("tap");
          show(id);
        });
      }
    })(tabs[n].id);
  }

  // Open on Planets by default — wait, let's check what's best! Opening on Planets immediately shows
  // a jaw-dropping full-screen 3D Gumdrop Candy Planet with rings, moons, custom house & avatars!
  // Let's open on Planets (or People) — actually Planets is an unforgettable first impression, and all 4 tabs are right in the top center pill!
  show("planets");
})();
