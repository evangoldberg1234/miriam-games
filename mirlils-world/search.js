/* Search Bar across items, outfits, hairstyles, worlds, pals, skits, and in-world trivia. */
(function (root) {
  var TRIVIA = [
    { id: "tr-saturn", q: "Which planet in our solar system has the biggest bright rings?", a: "Saturn! Its sparkling rings are made mostly of ice and rock.", kw: "planet rings space astronomy" },
    { id: "tr-rainbow", q: "What are the 7 colors of a rainbow in order?", a: "Red, orange, yellow, green, blue, indigo, and violet!", kw: "rainbow color palette" },
    { id: "tr-hair", q: "How can you make a brand new custom hair color in Mirlil's World?", a: "Open People → Haircut → Hair Color, slide your finger across the rainbow & palette, then tap + Save Color!", kw: "hair color custom slider palette save" },
    { id: "tr-highlights", q: "Can you add colorful streaks to your haircut?", a: "Yes! Open People → Haircut → Highlights and pick any preset or custom color.", kw: "hair highlights streaks dye" },
    { id: "tr-skit", q: "How do you put on a show with your friends?", a: "Open Skits, cast 2–3 stars, write 2–6 short beats, pick poses, and tap Play Skit!", kw: "skit stage show act play voice" },
    { id: "tr-moss", q: "Which Pretend Pal says 'Howzit!' and 'lekker'?", a: "Moss! You can call Moss on the World Phone or cast Moss in a Skit.", kw: "moss pal phone south africa en-za" },
    { id: "tr-gumdrop", q: "What does Gumdrop's candy planet smell like?", a: "Frosting! Gumdrop even stacks gumdrops into a frosting tower.", kw: "gumdrop candy planet pal" },
    { id: "tr-crystal", q: "What happens if you tap a blue crystal in Crystal's cave?", a: "It hums a magical song! Shimmering echoes bounce off the walls.", kw: "crystal cave pal secret" },
    { id: "tr-comet", q: "Which racing game does Comet love best?", a: "Cloud Hopper! Comet zooms around the floating clouds in a spacesuit.", kw: "comet cloud hopper spacesuit game" },
    { id: "tr-moon", q: "How many moons can one custom planet have in Mirlil's World?", a: "Up to 3 orbiting moons! Open Planets → Extras to toggle moons and rings.", kw: "moons planet orbit extras" },
    { id: "tr-ocean", q: "Which animal is the biggest creature on Earth?", a: "The blue whale! It swims in the ocean and is longer than two school buses.", kw: "ocean animal whale water biome" },
    { id: "tr-star", q: "What is the closest star to Earth?", a: "The Sun! It lights up the daytime sky and gives plants energy.", kw: "sun star galaxy space" },
    { id: "tr-primary", q: "Which two colors mix together to make purple?", a: "Red and blue! Try sliding halfway between them on the Hue bar.", kw: "purple violet color mix palette" },
    { id: "tr-biomes", q: "How many planet biomes can you explore?", a: "Seven! Ocean, Crystal, Forest, Candy, Desert, Cloud, and Galaxy.", kw: "biome world planet count" },
    { id: "tr-phone", q: "Are World Phone calls real phone calls?", a: "Nope! They are pretend in-game calls only using WORLD- numbers.", kw: "phone pretend world number safe" },
    { id: "tr-realistic", q: "How do you switch between Realistic 3D and Classic look?", a: "Tap the Realistic / Classic button in the top-right corner anytime!", kw: "realistic classic 3d style mode" }
  ];

  var FILTER_TABS = [
    { id: "all", label: "All" },
    { id: "hair", label: "Hair" },
    { id: "clothing", label: "Clothing" },
    { id: "people", label: "People & Pals" },
    { id: "worlds", label: "Worlds" },
    { id: "skits", label: "Skits" },
    { id: "trivia", label: "Trivia" },
    { id: "items", label: "Items" }
  ];

  function add(list, entry) {
    entry._hay = (
      String(entry.title || "") + " " +
      String(entry.subtitle || "") + " " +
      String(entry.keywords || "") + " " +
      String(entry.typeLabel || "") + " " +
      String(entry.answer || "")
    ).toLowerCase();
    list.push(entry);
  }

  function buildIndex(catalog, storeData, pals, skits) {
    var list = [];
    var cat = catalog || {};
    var data = storeData || {};
    var i;

    // Studios quick jumps
    add(list, {
      id: "jump-haircut", type: "hair", typeLabel: "Studio", icon: "💇",
      title: "Haircut Studio", subtitle: "Cuts, trim length, volume, bangs & highlights",
      keywords: "hair haircut trim cut style salon",
      action: { kind: "people", section: "hair", sub: "cut" }
    });
    add(list, {
      id: "jump-palette", type: "hair", typeLabel: "Palette", icon: "🌈",
      title: "Custom Color Palette", subtitle: "Slide your finger to mix & save custom colors",
      keywords: "palette color slider custom save swatch rainbow hair skin outfit",
      action: { kind: "people", section: "hair", sub: "color" }
    });
    add(list, {
      id: "jump-clothing", type: "clothing", typeLabel: "Studio", icon: "👗",
      title: "Clothing Studio", subtitle: "Tops, bottoms, dresses, jackets, shoes & hats",
      keywords: "clothing outfit fashion dress jacket shoes hat",
      action: { kind: "people", section: "clothing", sub: "outfit" }
    });
    add(list, {
      id: "jump-skits", type: "skits", typeLabel: "Studio", icon: "🎬",
      title: "Skit Studio", subtitle: "Cast stars, write beats & act on a 3D stage",
      keywords: "skit stage play show act theater dialogue",
      action: { kind: "skit-studio" }
    });

    // Hairstyles & bangs
    (cat.hairs || []).forEach(function (h) {
      add(list, {
        id: "hair-" + h.id, type: "hair", typeLabel: "Haircut", icon: "💇",
        title: h.label + " hair", subtitle: "Haircut base style",
        keywords: "hair haircut style cut " + h.id,
        action: { kind: "people", section: "hair", sub: "cut", patch: { hair: h.id } }
      });
    });
    (cat.bangs || []).forEach(function (b) {
      if (b.id === "none") return;
      add(list, {
        id: "bangs-" + b.id, type: "hair", typeLabel: "Bangs", icon: "✂️",
        title: b.label + " bangs", subtitle: "Haircut bangs style",
        keywords: "haircut bangs fringe " + b.id,
        action: { kind: "people", section: "hair", sub: "cut", patch: { bangs: b.id } }
      });
    });

    // Clothing pieces
    (cat.outfits || []).forEach(function (o) {
      add(list, {
        id: "outfit-" + o.id, type: "clothing", typeLabel: "Outfit", icon: "👗",
        title: o.label, subtitle: "Full outfit style",
        keywords: "clothing outfit dress wear " + o.id,
        action: { kind: "people", section: "clothing", sub: "outfit", patch: { outfit: o.id, top: "none", bottom: "none" } }
      });
    });
    (cat.tops || []).forEach(function (t) {
      if (t.id === "none") return;
      add(list, {
        id: "top-" + t.id, type: "clothing", typeLabel: "Top", icon: "👕",
        title: t.label, subtitle: "Clothing top piece",
        keywords: "shirt top clothing wear " + t.id,
        action: { kind: "people", section: "clothing", sub: "top", patch: { top: t.id } }
      });
    });
    (cat.bottoms || []).forEach(function (b) {
      if (b.id === "none") return;
      add(list, {
        id: "bottom-" + b.id, type: "clothing", typeLabel: "Bottom", icon: "👖",
        title: b.label, subtitle: "Clothing bottom piece",
        keywords: "pants skirt shorts bottom clothing " + b.id,
        action: { kind: "people", section: "clothing", sub: "bottom", patch: { bottom: b.id } }
      });
    });
    (cat.jackets || []).forEach(function (j) {
      if (j.id === "none") return;
      add(list, {
        id: "jacket-" + j.id, type: "clothing", typeLabel: "Jacket", icon: "🧥",
        title: j.label, subtitle: "Outer layer jacket",
        keywords: "coat jacket vest cardigan capelet clothing " + j.id,
        action: { kind: "people", section: "clothing", sub: "jacket", patch: { jacket: j.id } }
      });
    });
    (cat.shoes || []).forEach(function (sh) {
      add(list, {
        id: "shoe-" + sh.id, type: "clothing", typeLabel: "Shoes", icon: "👟",
        title: sh.label, subtitle: "Footwear style",
        keywords: "shoes boots sneakers sandals flats clothing " + sh.id,
        action: { kind: "people", section: "clothing", sub: "shoes", patch: { shoeStyle: sh.id } }
      });
    });
    (cat.hats || []).forEach(function (h) {
      if (h.id === "none") return;
      add(list, {
        id: "hat-" + h.id, type: "clothing", typeLabel: "Accessory", icon: "👑",
        title: h.label, subtitle: "Hat or hair accessory",
        keywords: "hat crown bow accessory clothing " + h.id,
        action: { kind: "people", section: "clothing", sub: "hat", patch: { hat: h.id } }
      });
    });

    // Skin tones & Hair colors
    (cat.skins || []).forEach(function (s) {
      add(list, {
        id: "skin-" + s.id, type: "hair", typeLabel: "Skin Tone", icon: "🎨",
        title: s.label + " skin tone", subtitle: "Preset skin swatch",
        swatch: s.color,
        keywords: "skin tone color palette " + s.id,
        action: { kind: "people", section: "skin", patch: { skin: s.id } }
      });
    });
    (cat.hairColors || []).forEach(function (c) {
      add(list, {
        id: "hcol-" + c.id, type: "hair", typeLabel: "Hair Color", icon: "🌈",
        title: c.label + " hair color", subtitle: "Apply to hair",
        swatch: c.color,
        keywords: "hair color dye palette " + c.id,
        action: { kind: "people", section: "hair", sub: "color", patch: { hairColor: c.id } }
      });
    });

    // Saved avatars
    (data.avatars || []).forEach(function (a) {
      add(list, {
        id: "ava-" + a.id, type: "people", typeLabel: "Avatar", icon: "🧑",
        title: a.name || "Character", subtitle: "Open in People Studio",
        keywords: "person avatar character friend " + (a.hair || "") + " " + (a.outfit || ""),
        action: { kind: "avatar", id: a.id }
      });
    });

    // Pretend pals
    (pals || []).forEach(function (p) {
      add(list, {
        id: "pal-" + p.id, type: "people", typeLabel: "Pal", icon: "📞",
        title: p.name, subtitle: "Pretend pal · Tap to call or act",
        keywords: "pal friend call phone " + p.name,
        action: { kind: "pal", id: p.id }
      });
    });

    // Pets
    (cat.pets || []).forEach(function (p) {
      if (p.id === "none") return;
      add(list, {
        id: "pet-" + p.id, type: "items", typeLabel: "Pet", icon: "🐾",
        title: p.label + " pet", subtitle: "Companion pet",
        keywords: "pet animal buddy companion " + p.id,
        action: { kind: "people", section: "pet", patch: { pet: p.id } }
      });
    });

    // Worlds / Planets / Biomes
    (data.planets || []).forEach(function (pl) {
      add(list, {
        id: "planet-" + pl.id, type: "worlds", typeLabel: "Planet", icon: "🪐",
        title: pl.name || "Planet", subtitle: (pl.biome || "") + " biome planet",
        keywords: "world planet explore " + (pl.biome || ""),
        action: { kind: "tab", tab: "planets" }
      });
    });
    (cat.biomes || []).forEach(function (bi) {
      add(list, {
        id: "biome-" + bi.id, type: "worlds", typeLabel: "Biome", icon: "🌍",
        title: bi.label + " biome", subtitle: "3D planet world theme",
        swatch: bi.ground,
        keywords: "world biome planet theme " + bi.id,
        action: { kind: "tab", tab: "planets" }
      });
    });

    // Houses & furniture
    (data.houses || []).forEach(function (h) {
      add(list, {
        id: "house-" + h.id, type: "items", typeLabel: "House", icon: "🏠",
        title: h.name || "House", subtitle: (h.style || "") + " 3D house",
        keywords: "house home room decorate " + (h.style || ""),
        action: { kind: "tab", tab: "houses" }
      });
    });
    (cat.furniture || []).forEach(function (f) {
      add(list, {
        id: "furn-" + f.id, type: "items", typeLabel: "Furniture", icon: "🪑",
        title: f.label, subtitle: "House furniture item",
        keywords: "furniture prop house decorate room " + f.id,
        action: { kind: "tab", tab: "houses" }
      });
    });

    // Games
    (data.games || []).forEach(function (g) {
      add(list, {
        id: "game-" + g.id, type: "items", typeLabel: "Mini-Game", icon: "🎮",
        title: g.name || "Game", subtitle: "Playable 3D mini-game",
        keywords: "game play arcade " + (g.template || ""),
        action: { kind: "tab", tab: "games" }
      });
    });
    (cat.templates || []).forEach(function (t) {
      add(list, {
        id: "tpl-" + t.id, type: "items", typeLabel: "Game Type", icon: "⭐",
        title: t.label, subtitle: t.hint || "3D game template",
        keywords: "game play arcade template " + t.id,
        action: { kind: "tab", tab: "games" }
      });
    });

    // Skits
    (skits || []).forEach(function (sk) {
      add(list, {
        id: "skit-" + sk.id, type: "skits", typeLabel: "Skit", icon: "🎬",
        title: sk.title, subtitle: (sk.beats ? sk.beats.length : 0) + " beats · " + (sk.backdrop || "") + " stage",
        keywords: "skit show play act " + (sk.backdrop || ""),
        action: { kind: "skit", id: sk.id }
      });
    });

    // In-world trivia & fun facts
    for (i = 0; i < TRIVIA.length; i++) {
      var tr = TRIVIA[i];
      add(list, {
        id: tr.id, type: "trivia", typeLabel: "Trivia", icon: "💡",
        title: tr.q, subtitle: "Tap to reveal answer",
        answer: tr.a,
        keywords: "trivia question fact quiz " + tr.kw,
        action: { kind: "trivia" }
      });
    }

    return list;
  }

  function scoreItem(item, q, words) {
    var title = String(item.title || "").toLowerCase();
    if (!q) return 1;
    if (title === q) return 120;
    if (title.indexOf(q) === 0) return 90;
    if (title.indexOf(q) !== -1) return 65;
    if (item._hay.indexOf(q) !== -1) return 40;
    var hits = 0;
    var i;
    for (i = 0; i < words.length; i++) {
      if (item._hay.indexOf(words[i]) !== -1) hits += 1;
    }
    if (hits === words.length && words.length > 0) return 28;
    return 0;
  }

  function search(index, query, opts) {
    opts = opts || {};
    var filter = opts.filter || "all";
    var limit = opts.limit || 28;
    var q = String(query || "").trim().toLowerCase();
    var words = q ? q.split(/\s+/).filter(Boolean) : [];
    var scored = [];
    var i;
    for (i = 0; i < index.length; i++) {
      var item = index[i];
      if (filter !== "all" && item.type !== filter) continue;
      var sc = scoreItem(item, q, words);
      if (sc > 0) scored.push({ item: item, score: sc });
    }
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.item.title).localeCompare(String(b.item.title));
    });
    return scored.slice(0, limit).map(function (s) { return s.item; });
  }

  /* ---- UI: Accessible Search Bar + Instant Results Overlay ---- */
  var overlay = null;
  var modalInput = null;
  var hudInput = null;
  var resultsEl = null;
  var filterRow = null;
  var curFilter = "all";
  var expandedTrivia = {};

  function speakTrivia(text) {
    try {
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") return;
      if (window.AUSfx && window.AUSfx.isMuted && window.AUSfx.isMuted()) return;
      window.speechSynthesis.cancel();
      var va = window.AUPhoneVoice;
      var voices = window.speechSynthesis.getVoices ? (window.speechSynthesis.getVoices() || []) : [];
      var chosen = va && va.pickVoice ? va.pickVoice(voices, "en-US", 0) : null;
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = va && va.utterLang ? va.utterLang(chosen, "en-US") : "en-US";
      if (chosen) u.voice = chosen;
      window.speechSynthesis.speak(u);
    } catch (err) { /* ignore */ }
  }

  function currentIndex() {
    var cat = window.AUCatalog || {};
    var data = window.AUStore ? window.AUStore.data() : {};
    var pals = window.AUSkits && window.AUSkits.PALS ? window.AUSkits.PALS : [];
    var skits = window.AUSkits && window.AUSkits.loadSkits ? window.AUSkits.loadSkits() : [];
    return buildIndex(cat, data, pals, skits);
  }

  function close() {
    if (overlay) overlay.hidden = true;
  }

  function runAction(item) {
    var act = item.action || {};
    if (window.AUSfx) window.AUSfx.play("tap");
    if (act.kind === "trivia") {
      expandedTrivia[item.id] = !expandedTrivia[item.id];
      paintResults(modalInput ? modalInput.value : "");
      return;
    }
    close();
    if (act.kind === "people" && window.AUPeople && window.AUPeople.openStudio) {
      window.AUPeople.openStudio(act.section, act.sub, act.patch);
      return;
    }
    if (act.kind === "avatar" && window.AUPeople && window.AUStore) {
      var av = window.AUStore.avatar(act.id);
      if (av) {
        if (window.AUApp) window.AUApp.show("people");
        window.AUPeople.openAvatar(av);
      }
      return;
    }
    if (act.kind === "pal" && window.AUPhone) {
      window.AUPhone.open();
      return;
    }
    if (act.kind === "skit-studio" && window.AUApp) {
      window.AUApp.show("skits");
      return;
    }
    if (act.kind === "skit" && window.AUSkits && window.AUSkits.openSkitById) {
      window.AUSkits.openSkitById(act.id);
      return;
    }
    if (act.kind === "tab" && window.AUApp) {
      window.AUApp.show(act.tab);
    }
  }

  function paintFilters() {
    if (!filterRow) return;
    while (filterRow.firstChild) filterRow.removeChild(filterRow.firstChild);
    var i;
    for (i = 0; i < FILTER_TABS.length; i++) {
      (function (tab) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "au-pick au-subcat" + (curFilter === tab.id ? " is-on" : "");
        b.textContent = tab.label;
        b.setAttribute("aria-pressed", curFilter === tab.id ? "true" : "false");
        b.addEventListener("click", function () {
          curFilter = tab.id;
          paintFilters();
          paintResults(modalInput ? modalInput.value : "");
        });
        filterRow.appendChild(b);
      })(FILTER_TABS[i]);
    }
  }

  function paintResults(q) {
    if (!resultsEl) return;
    while (resultsEl.firstChild) resultsEl.removeChild(resultsEl.firstChild);
    var hits = search(currentIndex(), q, { filter: curFilter, limit: 30 });
    if (!hits.length) {
      var empty = document.createElement("p");
      empty.className = "au-empty au-search-empty";
      empty.textContent = "No matches yet. Try \"hair\", \"jacket\", \"skit\", \"candy\", or \"rings\"!";
      resultsEl.appendChild(empty);
      return;
    }
    var i;
    for (i = 0; i < hits.length; i++) {
      (function (item) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "au-search-item";
        var lead = document.createElement("span");
        lead.className = "au-search-icon";
        if (item.swatch) {
          lead.style.background = item.swatch;
          lead.classList.add("is-swatch");
        } else {
          lead.textContent = item.icon || "✨";
        }
        var copy = document.createElement("span");
        copy.className = "au-search-copy";
        var t = document.createElement("span");
        t.className = "au-search-title";
        t.textContent = item.title;
        var sub = document.createElement("span");
        sub.className = "au-search-sub";
        sub.textContent = item.answer && expandedTrivia[item.id] ? item.answer : item.subtitle;
        copy.appendChild(t);
        copy.appendChild(sub);

        var tag = document.createElement("span");
        tag.className = "au-search-tag";
        tag.textContent = item.typeLabel;

        card.appendChild(lead);
        card.appendChild(copy);
        card.appendChild(tag);
        card.addEventListener("click", function () { runAction(item); });

        resultsEl.appendChild(card);

        if (item.answer && expandedTrivia[item.id]) {
          var bar = document.createElement("div");
          bar.className = "au-search-trivia-bar";
          var readBtn = document.createElement("button");
          readBtn.type = "button";
          readBtn.className = "au-pick au-subcat";
          readBtn.textContent = "🔊 Read Answer";
          readBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            speakTrivia(item.answer);
          });
          bar.appendChild(readBtn);
          resultsEl.appendChild(bar);
        }
      })(hits[i]);
    }
  }

  function open(initialQuery) {
    if (!overlay) return;
    overlay.hidden = false;
    if (modalInput) {
      if (typeof initialQuery === "string") modalInput.value = initialQuery;
      paintFilters();
      paintResults(modalInput.value);
      window.setTimeout(function () {
        try { modalInput.focus(); } catch (err) { /* ignore */ }
      }, 20);
    }
  }

  function mount() {
    if (typeof document === "undefined") return;
    hudInput = document.getElementById("au-search-input");
    var triggerBtn = document.getElementById("au-search-btn");
    overlay = document.getElementById("au-search-modal");
    modalInput = document.getElementById("au-search-modal-input");
    resultsEl = document.getElementById("au-search-results");
    filterRow = document.getElementById("au-search-filters");
    var closeBtn = document.getElementById("au-search-close");

    if (hudInput) {
      hudInput.addEventListener("focus", function () {
        var val = hudInput.value;
        hudInput.blur();
        open(val);
      });
      hudInput.addEventListener("input", function () {
        open(hudInput.value);
      });
    }
    if (triggerBtn) {
      triggerBtn.addEventListener("click", function () {
        if (window.AUSfx) window.AUSfx.play("tap");
        open("");
      });
    }
    if (modalInput) {
      modalInput.addEventListener("input", function () {
        paintResults(modalInput.value);
      });
      modalInput.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          close();
        }
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", close);
    }
    if (overlay) {
      overlay.addEventListener("click", function (ev) {
        if (ev.target === overlay) close();
      });
    }

    // Gentle "/" shortcut only (NO space-bar shortcut!)
    window.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && overlay && !overlay.hidden) {
        close();
        return;
      }
      var tag = ev.target && ev.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (ev.key === "/" && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
        ev.preventDefault();
        open("");
      }
    });
  }

  var api = {
    TRIVIA: TRIVIA,
    FILTER_TABS: FILTER_TABS,
    buildIndex: buildIndex,
    search: search,
    mount: mount,
    open: open,
    close: close
  };

  root.AUSearch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
