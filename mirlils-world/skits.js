/* Skit Studio: cast 2-3 characters, write 2-6 short beats, act them out live on a 3D stage! */
(function (root) {
  var KEY = "miriam-au-skits";
  var MIN_CAST = 2;
  var MAX_CAST = 3;
  var MIN_BEATS = 2;
  var MAX_BEATS = 6;
  var MAX_LINE = 90;

  var BACKDROPS = [
    { id: "candy", label: "🍬 Candy Planet" },
    { id: "crystal", label: "💎 Crystal Cave" },
    { id: "ocean", label: "🌊 Ocean Cove" },
    { id: "forest", label: "🌲 Forest Glade" },
    { id: "cloud", label: "☁️ Cloud Club" },
    { id: "galaxy", label: "🌌 Galaxy Stage" },
    { id: "desert", label: "🏜️ Sunset Desert" },
    { id: "cottage", label: "🏠 Star Cottage" },
    { id: "studio", label: "✨ Sparkle Studio" }
  ];

  var POSES = [
    { id: "wave", label: "👋 Wave" },
    { id: "laugh", label: "😂 Laugh" },
    { id: "jump", label: "⬆️ Jump" },
    { id: "sparkle", label: "✨ Sparkle" },
    { id: "dance", label: "💃 Dance" },
    { id: "spin", label: "🌀 Spin" },
    { id: "think", label: "🤔 Think" },
    { id: "cheer", label: "🎉 Cheer" }
  ];

  var STARTER_LINES = [
    "Hi! Welcome to my sparkle planet!",
    "Whoa! Did you see that falling star?",
    "Let's have a dance party right now!",
    "Howzit! That is lekker awesome!",
    "Your new haircut looks SO cool!",
    "Race you to the rainbow moon!",
    "Best friends forever — high five!",
    "Wait… I hear a giggle in the clouds!"
  ];

  var PALS = [
    {
      id: "pal-gumdrop", name: "Gumdrop", pretend: true,
      skin: "rose", hair: "puffs", hairColor: "#ff6ec7", eyes: "happy",
      outfit: "dress", outfitColor: "#ff5d8f", hat: "bow", pet: "none"
    },
    {
      id: "pal-crystal", name: "Crystal", pretend: true,
      skin: "lavender", hair: "waves", hairColor: "#7b4bff", eyes: "starry",
      outfit: "cape", outfitColor: "#49d6ff", hat: "crown", pet: "none"
    },
    {
      id: "pal-comet", name: "Comet", pretend: true,
      skin: "amber", hair: "short", hairColor: "#14a3c4", eyes: "cool",
      outfit: "spacesuit", outfitColor: "#00bbf9", hat: "antenna", pet: "none"
    },
    {
      id: "pal-moss", name: "Moss", pretend: true,
      skin: "peach", hair: "curly", hairColor: "#3cba6a", eyes: "wink",
      outfit: "overalls", outfitColor: "#3cba6a", hat: "flower", pet: "none"
    }
  ];

  var PRELOADED_SKITS = [
    {
      id: "skit-candy-party",
      title: "Candy Planet Dance-Off",
      backdrop: "candy",
      cast: ["seed-luna", "pal-gumdrop"],
      beats: [
        { speaker: 0, line: "Hi! Welcome to my sparkle planet!", pose: "wave" },
        { speaker: 1, line: "Let's have a dance party right now!", pose: "dance" },
        { speaker: 0, line: "Whoa! Your outfit is SO shiny!", pose: "sparkle" },
        { speaker: 1, line: "Best friends forever — high five!", pose: "cheer" }
      ]
    },
    {
      id: "skit-moon-adventure",
      title: "Rainbow Moon Race",
      backdrop: "galaxy",
      cast: ["seed-pip", "pal-moss", "pal-comet"],
      beats: [
        { speaker: 0, line: "Wait… I hear a giggle in the clouds!", pose: "think" },
        { speaker: 1, line: "Howzit! That is lekker awesome!", pose: "laugh" },
        { speaker: 2, line: "Race you to the rainbow moon!", pose: "jump" },
        { speaker: 1, line: "Ready, set, sparkle!", pose: "sparkle" }
      ]
    }
  ];

  var memorySkits = null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function storageOf(custom) {
    if (custom) return custom;
    try {
      if (typeof localStorage !== "undefined") return localStorage;
    } catch (err) { /* ignore */ }
    return null;
  }

  function cleanText(value, max, fallback) {
    var s = String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
    if (!s) s = fallback || "";
    if (s.length > max) s = s.slice(0, max);
    return s;
  }

  function validId(list, id, fallback) {
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return id;
    return fallback;
  }

  function normalizeSkit(raw) {
    var src = raw && typeof raw === "object" ? raw : {};
    var rawCast = Array.isArray(src.cast) ? src.cast : [];
    var cast = [];
    var i;
    for (i = 0; i < rawCast.length && cast.length < MAX_CAST; i++) {
      var cid = String(rawCast[i] || "").trim();
      if (cid) cast.push(cid);
    }
    var fallbackCast = ["seed-luna", "pal-gumdrop", "pal-moss"];
    while (cast.length < MIN_CAST) {
      cast.push(fallbackCast[cast.length] || "pal-gumdrop");
    }

    var rawBeats = Array.isArray(src.beats) ? src.beats : [];
    var beats = [];
    for (i = 0; i < rawBeats.length && beats.length < MAX_BEATS; i++) {
      var b = rawBeats[i] && typeof rawBeats[i] === "object" ? rawBeats[i] : {};
      var sp = Math.max(0, Math.min(cast.length - 1, Math.floor(Number(b.speaker) || 0)));
      var line = cleanText(b.line, MAX_LINE, STARTER_LINES[i % STARTER_LINES.length]);
      var pose = validId(POSES, b.pose, "wave");
      beats.push({ speaker: sp, line: line, pose: pose });
    }
    while (beats.length < MIN_BEATS) {
      beats.push({
        speaker: beats.length % cast.length,
        line: STARTER_LINES[beats.length % STARTER_LINES.length],
        pose: beats.length % 2 === 0 ? "wave" : "laugh"
      });
    }

    return {
      id: cleanText(src.id, 48, "skit-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 9999).toString(36)),
      title: cleanText(src.title, 28, "My Skit"),
      backdrop: validId(BACKDROPS, src.backdrop, "candy"),
      cast: cast,
      beats: beats
    };
  }

  function loadSkits(customStorage) {
    var st = storageOf(customStorage);
    if (!st) {
      if (!memorySkits) memorySkits = clone(PRELOADED_SKITS);
      return clone(memorySkits);
    }
    try {
      var raw = st.getItem(KEY);
      if (!raw) {
        var seeded = clone(PRELOADED_SKITS);
        st.setItem(KEY, JSON.stringify(seeded));
        return seeded;
      }
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.length) return clone(PRELOADED_SKITS);
      return parsed.map(normalizeSkit);
    } catch (err) {
      return clone(PRELOADED_SKITS);
    }
  }

  function writeSkits(list, customStorage) {
    var clean = Array.isArray(list) ? list.map(normalizeSkit) : [];
    var st = storageOf(customStorage);
    if (!st) {
      memorySkits = clone(clean);
      return clone(clean);
    }
    try {
      st.setItem(KEY, JSON.stringify(clean));
    } catch (err) {
      memorySkits = clone(clean);
    }
    return clone(clean);
  }

  function saveSkit(skit, customStorage) {
    var item = normalizeSkit(skit);
    var list = loadSkits(customStorage);
    var found = false;
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === item.id) {
        list[i] = item;
        found = true;
        break;
      }
    }
    if (!found) list.unshift(item);
    if (list.length > 20) list.length = 20;
    writeSkits(list, customStorage);
    return item;
  }

  function removeSkit(id, customStorage) {
    var list = loadSkits(customStorage).filter(function (s) { return s.id !== id; });
    writeSkits(list, customStorage);
    return list;
  }

  function resetMemory() {
    memorySkits = null;
  }

  /* ---- Interactive 3D Skit Studio UI ---- */
  var CATS = [
    { id: "beats", label: "🎬 Beats" },
    { id: "cast", label: "🎭 Cast" },
    { id: "stage", label: "🌍 Stage" },
    { id: "saved", label: "⭐ Saved" }
  ];

  var draft = null;
  var catId = "beats";
  var editBeat = 0;
  var active = false;
  var playing = false;
  var playIndex = 0;
  var playTimer = 0;
  var voiceOn = false; // Never autoplay on page load!
  var deleteArmed = false;
  var panelRoot = null;
  var stageOverlay = null;
  var headHint = null;
  var catRow = null;
  var bodyBox = null;
  var nameInput = null;
  var delBtn = null;
  var playBtn = null;

  function store() { return root.AUStore; }
  function ui() { return root.AUUI; }
  function draw() { return root.AUDraw; }
  function voicesApi() { return root.AUPhoneVoice; }

  function allCastChoices() {
    var list = [];
    var avatars = (store() && store().data().avatars) || [];
    var i;
    for (i = 0; i < avatars.length; i++) {
      list.push(avatars[i]);
    }
    for (i = 0; i < PALS.length; i++) {
      list.push(PALS[i]);
    }
    return list;
  }

  function findActor(id) {
    var all = allCastChoices();
    var i;
    for (i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    return all[0] || PALS[0];
  }

  function ensureDraft() {
    if (draft) return;
    var saved = loadSkits();
    draft = clone(saved[0] || PRELOADED_SKITS[0]);
  }

  function stopSpeaking() {
    try {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (err) { /* ignore */ }
  }

  function speakBeatLine(actor, text) {
    if (!actor || !text) return;
    if (typeof window === "undefined" || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") return;
    if (window.AUSfx && window.AUSfx.isMuted && window.AUSfx.isMuted()) return;
    stopSpeaking();
    try {
      var utter = new window.SpeechSynthesisUtterance(text);
      var va = voicesApi();
      var tune = va && va.tuneFor ? va.tuneFor(actor.id, actor.name) : { accent: "en-US", pitch: 1.08, rate: 1.0, slot: 0 };
      var list = window.speechSynthesis.getVoices ? (window.speechSynthesis.getVoices() || []) : [];
      var chosen = va && va.pickVoice ? va.pickVoice(list, tune.accent, tune.slot) : null;
      utter.pitch = tune.pitch;
      utter.rate = tune.rate;
      utter.volume = 0.95;
      utter.lang = va && va.utterLang ? va.utterLang(chosen, tune.accent) : tune.accent;
      if (chosen) utter.voice = chosen;
      window.speechSynthesis.speak(utter);
    } catch (err) { /* ignore speech errors */ }
  }

  function clearPlayTimer() {
    if (playTimer) {
      window.clearTimeout(playTimer);
      playTimer = 0;
    }
  }

  function stopPlayback() {
    clearPlayTimer();
    stopSpeaking();
    playing = false;
    if (stageOverlay) stageOverlay.hidden = true;
    if (playBtn) playBtn.textContent = "▶ Play Skit";
    var eng = window.AU3D && window.AU3D.engine && window.AU3D.engine();
    if (eng && eng.highlightSkitActor) eng.highlightSkitActor(-1);
  }

  function paintStageBubble(beat, index) {
    if (!stageOverlay) return;
    var u = ui();
    u.clear(stageOverlay);
    var castIds = draft.cast || [];
    var actor = findActor(castIds[beat.speaker] || castIds[0]);
    var total = draft.beats.length;

    var bubble = u.el("div", "au-skit-bubble pos-" + (castIds.length === 2 ? (beat.speaker === 0 ? "left" : "right") : (beat.speaker === 0 ? "left" : beat.speaker === 1 ? "center" : "right")));
    var who = u.el("span", "au-skit-speaker", actor.name);
    var txt = u.el("p", "au-skit-line", beat.line);
    var foot = u.el("div", "au-skit-bubble-foot");
    var dots = u.el("span", "au-skit-progress", "Beat " + (index + 1) + " / " + total);
    var speakNow = u.btn("au-skit-mini-btn", "🔊");
    speakNow.setAttribute("aria-label", "Speak this line");
    speakNow.addEventListener("click", function () {
      speakBeatLine(actor, beat.line);
    });
    var nextBtn = u.btn("au-skit-mini-btn", index + 1 < total ? "Next →" : "Replay ↺");
    nextBtn.addEventListener("click", function () {
      clearPlayTimer();
      playBeat(index + 1 < total ? index + 1 : 0);
    });
    var stopBtn = u.btn("au-skit-mini-btn is-stop", "■ Stop");
    stopBtn.addEventListener("click", stopPlayback);

    foot.appendChild(dots);
    foot.appendChild(speakNow);
    foot.appendChild(nextBtn);
    foot.appendChild(stopBtn);
    bubble.appendChild(who);
    bubble.appendChild(txt);
    bubble.appendChild(foot);
    stageOverlay.appendChild(bubble);
    stageOverlay.hidden = false;
  }

  function playBeat(index) {
    ensureDraft();
    if (!draft.beats.length) return;
    if (index >= draft.beats.length) {
      stopPlayback();
      return;
    }
    playing = true;
    playIndex = index;
    var beat = draft.beats[index];
    var actor = findActor(draft.cast[beat.speaker] || draft.cast[0]);
    if (playBtn) playBtn.textContent = "■ Stop";
    paintStageBubble(beat, index);

    var eng = window.AU3D && window.AU3D.engine && window.AU3D.engine();
    if (eng && eng.triggerSkitActor) {
      eng.triggerSkitActor(beat.speaker, beat.pose || "wave");
    }
    if (window.AUSfx) window.AUSfx.play(beat.pose === "jump" ? "jump" : "emote");
    if (voiceOn) speakBeatLine(actor, beat.line);

    clearPlayTimer();
    var duration = Math.max(2400, Math.min(4800, 1800 + beat.line.length * 52));
    playTimer = window.setTimeout(function () {
      if (!playing || !active) return;
      if (index + 1 < draft.beats.length) playBeat(index + 1);
      else {
        playTimer = 0;
        playing = false;
        if (playBtn) playBtn.textContent = "▶ Play Skit";
      }
    }, duration);
  }

  function startPlayback() {
    ensureDraft();
    if (!active && window.AUApp && window.AUApp.show) {
      window.AUApp.show("skits");
    }
    playBeat(0);
  }

  function sync3D() {
    if (!active || !window.AU3D) return;
    ensureDraft();
    var castSpecs = draft.cast.map(findActor);
    window.AU3D.whenReady(function (eng) {
      if (!active || !eng.showSkitStage) return;
      eng.showSkitStage(draft.backdrop || "candy", castSpecs, {
        activeIndex: playing ? playIndex : -1
      });
    });
  }

  function paintTools() {
    if (!active || !window.AU3D) return;
    var u = ui();
    var btns = [];
    var playQuick = u.btn("au-tool-pill au-tool-play", playing ? "■ Stop Skit" : "▶ Play Skit");
    playQuick.addEventListener("click", function () {
      if (playing) stopPlayback();
      else startPlayback();
    });
    btns.push(playQuick);

    var voiceQuick = u.btn("au-tool-pill" + (voiceOn ? " is-on" : ""), voiceOn ? "🔊 Voice On" : "🔇 Voice Off");
    voiceQuick.setAttribute("aria-pressed", voiceOn ? "true" : "false");
    voiceQuick.addEventListener("click", function () {
      voiceOn = !voiceOn;
      if (!voiceOn) stopSpeaking();
      paintTools();
    });
    btns.push(voiceQuick);

    window.AU3D.setQuickTools(btns);
    window.AU3D.setControlsVisible(false);
  }

  function renderBeats() {
    var u = ui();
    var beats = draft.beats;
    if (editBeat >= beats.length) editBeat = beats.length - 1;
    if (editBeat < 0) editBeat = 0;

    // Beat selector pills + Add Beat
    var top = u.el("div", "au-row au-opts");
    var i;
    for (i = 0; i < beats.length; i++) {
      (function (idx) {
        var b = u.btn("au-pick" + (idx === editBeat ? " is-on" : ""), "Beat " + (idx + 1));
        b.setAttribute("aria-pressed", idx === editBeat ? "true" : "false");
        b.addEventListener("click", function () {
          editBeat = idx;
          paint();
        });
        top.appendChild(b);
      })(i);
    }
    if (beats.length < MAX_BEATS) {
      var addBtn = u.btn("au-pick au-skit-add", "+ Add Beat");
      addBtn.addEventListener("click", function () {
        if (window.AUSfx) window.AUSfx.play("pop");
        beats.push({
          speaker: beats.length % draft.cast.length,
          line: STARTER_LINES[beats.length % STARTER_LINES.length],
          pose: POSES[beats.length % POSES.length].id
        });
        editBeat = beats.length - 1;
        paint();
      });
      top.appendChild(addBtn);
    }
    if (beats.length > MIN_BEATS) {
      var remBtn = u.btn("au-pick au-btn-quiet", "− Remove");
      remBtn.addEventListener("click", function () {
        beats.splice(editBeat, 1);
        editBeat = Math.max(0, editBeat - 1);
        paint();
      });
      top.appendChild(remBtn);
    }
    bodyBox.appendChild(top);

    var cur = beats[editBeat];

    // Speaker selector
    var spRow = u.el("div", "au-row au-opts");
    for (i = 0; i < draft.cast.length; i++) {
      (function (idx) {
        var actor = findActor(draft.cast[idx]);
        var b = u.btn("au-pick" + (cur.speaker === idx ? " is-on" : ""), "🗣️ " + actor.name);
        b.setAttribute("aria-pressed", cur.speaker === idx ? "true" : "false");
        b.addEventListener("click", function () {
          cur.speaker = idx;
          paint();
        });
        spRow.appendChild(b);
      })(i);
    }
    bodyBox.appendChild(spRow);

    // Line input + Speak preview
    var lineRow = u.el("div", "au-skit-line-row");
    var lineIn = document.createElement("input");
    lineIn.type = "text";
    lineIn.className = "au-name au-skit-input";
    lineIn.maxLength = MAX_LINE;
    lineIn.placeholder = "Type what they say…";
    lineIn.value = cur.line;
    lineIn.setAttribute("aria-label", "Skit dialogue line");
    lineIn.addEventListener("input", function () {
      cur.line = lineIn.value.slice(0, MAX_LINE);
    });
    var speakBtn = u.btn("au-btn", "🔊");
    speakBtn.setAttribute("aria-label", "Preview this line out loud");
    speakBtn.addEventListener("click", function () {
      speakBeatLine(findActor(draft.cast[cur.speaker] || draft.cast[0]), cur.line);
    });
    lineRow.appendChild(lineIn);
    lineRow.appendChild(speakBtn);
    bodyBox.appendChild(lineRow);

    // Quick starter lines row
    var starterRow = u.el("div", "au-row au-opts");
    for (i = 0; i < STARTER_LINES.length; i++) {
      (function (phrase) {
        var shortLbl = phrase.length > 26 ? phrase.slice(0, 24) + "…" : phrase;
        var b = u.btn("au-pick au-subcat", shortLbl);
        b.title = phrase;
        b.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("tap");
          cur.line = phrase;
          lineIn.value = phrase;
        });
        starterRow.appendChild(b);
      })(STARTER_LINES[i]);
    }
    bodyBox.appendChild(starterRow);

    // Pose / Emote selector
    var poseRow = u.el("div", "au-row au-opts");
    u.fillPicks(poseRow, POSES, function (p) { return cur.pose === p.id; }, function (p) {
      cur.pose = p.id;
      var eng = window.AU3D && window.AU3D.engine && window.AU3D.engine();
      if (eng && eng.triggerSkitActor) eng.triggerSkitActor(cur.speaker, p.id);
      paint();
    });
    bodyBox.appendChild(poseRow);
  }

  function renderCast() {
    var u = ui();
    var choices = allCastChoices();
    var hint = u.el("p", "au-hint", "Tap 2 to 3 stars for your skit cast (" + draft.cast.length + " / 3 selected):");
    bodyBox.appendChild(hint);

    var row = u.el("div", "au-row au-opts");
    var i;
    for (i = 0; i < choices.length; i++) {
      (function (actor) {
        var idx = draft.cast.indexOf(actor.id);
        var on = idx !== -1;
        var lbl = (on ? "✓ " : "") + actor.name + (actor.pretend ? " (Pal)" : "");
        var b = u.btn("au-pick" + (on ? " is-on" : ""), lbl);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("pop");
          if (on) {
            if (draft.cast.length <= MIN_CAST) return;
            draft.cast = draft.cast.filter(function (id) { return id !== actor.id; });
            var j;
            for (j = 0; j < draft.beats.length; j++) {
              if (draft.beats[j].speaker >= draft.cast.length) draft.beats[j].speaker = 0;
            }
          } else {
            if (draft.cast.length >= MAX_CAST) draft.cast.shift();
            draft.cast.push(actor.id);
          }
          paint();
        });
        row.appendChild(b);
      })(choices[i]);
    }
    bodyBox.appendChild(row);
  }

  function renderStage() {
    var u = ui();
    var row = u.el("div", "au-row au-opts");
    u.fillPicks(row, BACKDROPS, function (item) { return draft.backdrop === item.id; }, function (item) {
      draft.backdrop = item.id;
      paint();
    });
    bodyBox.appendChild(row);
  }

  function renderSaved() {
    var u = ui();
    var saved = loadSkits();
    var gal = u.el("div", "au-gallery");
    u.fillCards(gal, saved, draft.id, function (s) {
      return draw() ? draw().avatarSvg(findActor(s.cast[0]), s.title) : "";
    }, function (s) { return s.title; }, function (s) {
      stopPlayback();
      draft = clone(s);
      editBeat = 0;
      deleteArmed = false;
      paint();
    }, function (s) { return s.beats.length + "🎬"; });
    bodyBox.appendChild(gal);
  }

  function paint() {
    if (!panelRoot) return;
    ensureDraft();
    var u = ui();
    headHint.textContent = "Cast 2–3 stars, write 2–6 short beats, pick poses & tap Play Skit! Voice is optional (tap-to-speak).";
    nameInput.value = draft.title || "";
    u.fillCats(catRow, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    u.clear(bodyBox);
    if (catId === "beats") renderBeats();
    else if (catId === "cast") renderCast();
    else if (catId === "stage") renderStage();
    else renderSaved();

    delBtn.textContent = deleteArmed ? "Sure?" : "Delete";
    delBtn.disabled = !draft.id || loadSkits().length <= 1;
    if (active) {
      paintTools();
      sync3D();
    }
  }

  function mount(rootEl) {
    if (!rootEl || typeof document === "undefined") return;
    panelRoot = rootEl;
    stageOverlay = document.getElementById("au-skit-stage-ui");
    var u = ui();
    u.clear(panelRoot);

    headHint = u.el("p", "au-hint");
    headHint.setAttribute("aria-live", "polite");
    catRow = u.el("div", "au-row au-cats");
    bodyBox = u.el("div", "au-studio-box");
    var bar = u.el("div", "au-bar");
    nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "au-name";
    nameInput.maxLength = 28;
    nameInput.placeholder = "Skit title";
    nameInput.setAttribute("aria-label", "Skit title");
    nameInput.addEventListener("input", function () {
      draft.title = nameInput.value;
      deleteArmed = false;
    });

    var actions = u.el("div", "au-actions");
    playBtn = u.btn("au-btn au-btn-play", "▶ Play Skit");
    var saveBtn = u.btn("au-btn au-btn-main", "Save");
    var newBtn = u.btn("au-btn", "New");
    delBtn = u.btn("au-btn au-btn-quiet", "Delete");
    actions.appendChild(playBtn);
    actions.appendChild(saveBtn);
    actions.appendChild(newBtn);
    actions.appendChild(delBtn);
    bar.appendChild(nameInput);
    bar.appendChild(actions);

    panelRoot.appendChild(headHint);
    panelRoot.appendChild(catRow);
    panelRoot.appendChild(bodyBox);
    panelRoot.appendChild(bar);

    playBtn.addEventListener("click", function () {
      if (playing) stopPlayback();
      else startPlayback();
    });
    saveBtn.addEventListener("click", function () {
      draft.title = (nameInput.value || "").replace(/^\s+|\s+$/g, "") || "My Skit";
      draft = saveSkit(draft);
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("save");
      paint();
    });
    newBtn.addEventListener("click", function () {
      stopPlayback();
      var avatars = (store() && store().data().avatars) || [];
      draft = normalizeSkit({
        id: "skit-" + Date.now().toString(36),
        title: "New Skit",
        backdrop: "candy",
        cast: [avatars[0] ? avatars[0].id : "seed-luna", "pal-gumdrop"],
        beats: [
          { speaker: 0, line: STARTER_LINES[0], pose: "wave" },
          { speaker: 1, line: STARTER_LINES[2], pose: "dance" }
        ]
      });
      editBeat = 0;
      catId = "beats";
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("tap");
      paint();
      nameInput.focus();
    });
    delBtn.addEventListener("click", function () {
      if (loadSkits().length <= 1) return;
      if (!deleteArmed) {
        deleteArmed = true;
        delBtn.textContent = "Sure?";
        return;
      }
      stopPlayback();
      var left = removeSkit(draft.id);
      draft = clone(left[0] || PRELOADED_SKITS[0]);
      editBeat = 0;
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("erase");
      paint();
    });

    paint();
  }

  function openSkitById(id) {
    var list = loadSkits();
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        draft = clone(list[i]);
        break;
      }
    }
    catId = "beats";
    editBeat = 0;
    if (window.AUApp && window.AUApp.show) window.AUApp.show("skits");
    paint();
  }

  var api = {
    KEY: KEY,
    MIN_CAST: MIN_CAST,
    MAX_CAST: MAX_CAST,
    MIN_BEATS: MIN_BEATS,
    MAX_BEATS: MAX_BEATS,
    BACKDROPS: BACKDROPS,
    POSES: POSES,
    STARTER_LINES: STARTER_LINES,
    PALS: PALS,
    PRELOADED_SKITS: PRELOADED_SKITS,
    normalizeSkit: normalizeSkit,
    loadSkits: loadSkits,
    saveSkit: saveSkit,
    removeSkit: removeSkit,
    resetMemory: resetMemory,
    mount: mount,
    openSkitById: openSkitById,
    activate: function () {
      active = true;
      paint();
    },
    deactivate: function () {
      stopPlayback();
      active = false;
    }
  };

  root.AUSkits = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
