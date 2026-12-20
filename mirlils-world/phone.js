/* Pretend World Phone. In-game numbers only. No real calls, no phone links. */
(function () {
  var store = window.AUStore;
  var draw = window.AUDraw;
  var ui = window.AUUI;
  var voicesApi = window.AUPhoneVoice;

  var PRETEND_PALS = [
    {
      id: "pal-gumdrop", name: "Gumdrop", portrait: "preset-star", worldNumber: "201", pretend: true,
      greeting: "Hi! My candy planet smells like frosting!",
      replies: {
        wave: "Hi hi! I'm waving a giant lollipop at you!",
        laugh: "Hee hee! You just made the gumdrops bounce!",
        heart: "Aww, sending you a sparkly marshmallow heart!",
        star: "Yay! A golden sugar star just for you!",
        whatsup: "I'm stacking gumdrops into a frosting tower!",
        play: "Yes! Race you to the candy moon!",
        secret: "The frosting rain is made of sprinkles. Don't tell!"
      }
    },
    {
      id: "pal-crystal", name: "Crystal", portrait: "preset-moon", worldNumber: "202", pretend: true,
      greeting: "Hello! Come explore my crystal cave!",
      replies: {
        wave: "Hello friend! The crystals shimmer when you wave.",
        laugh: "Oh, that echoes so nicely in my cave!",
        heart: "Sending a glowing rainbow crystal heart!",
        star: "Here is a bright starstone from my planet.",
        whatsup: "I'm sorting glowing crystals by color.",
        play: "Let's hunt for the hidden moon crystal!",
        secret: "If you tap a blue crystal, it hums a song."
      }
    },
    {
      id: "pal-comet", name: "Comet", portrait: "preset-pilot", worldNumber: "203", pretend: true,
      greeting: "Zoom! Ready for a Cloud Hopper race?",
      replies: {
        wave: "Whoosh! High-five from orbit!",
        laugh: "Haha, I almost did a flip in my spacesuit!",
        heart: "Roger that! Big cosmic heart received!",
        star: "Zoom zoom! Ten bonus rocket stars for you!",
        whatsup: "Fueling up for a Cloud Hopper lap!",
        play: "You're on! Last one to the rings buys moon snacks!",
        secret: "My ship can do a silent loop if you hold still."
      }
    },
    {
      id: "pal-moss", name: "Moss", portrait: "preset-flower", worldNumber: "204", pretend: true,
      greeting: "Howzit! I planted glowing flowers. Lekker, right?",
      replies: {
        wave: "Howzit! Even the pine trees are waving back.",
        laugh: "Ha! That's lekker funny, ja totally!",
        heart: "Ja, sending a warm garden heart. Lekker!",
        star: "You earned a firefly star. Howzit, superstar!",
        whatsup: "Just watering the glowing flowers. Howzit with you?",
        play: "Ja, totally! Let's race through the fern maze!",
        secret: "The fireflies blink lekker when you whisper. Howzit cool?"
      }
    }
  ];

  var GREETINGS = [
    "Hi! I was building a planet.",
    "Hello! Want to play a 3D game?",
    "You called! I saved you a golden star.",
    "Hi from my cozy house!",
    "Beep beep. I mean, hello!"
  ];
  var EMOTES = [
    { id: "wave", label: "👋 Wave", burst: "👋", line: "I'm waving back!" },
    { id: "laugh", label: "😂 Laugh", burst: "😂", line: "Hee hee! That's so funny!" },
    { id: "heart", label: "💖 Heart", burst: "💖", line: "Sending you a big heart!" },
    { id: "star", label: "⭐ Star", burst: "⭐", line: "You get a shiny gold star!" }
  ];
  var TALKS = [
    { id: "whatsup", label: "What's up?", burst: "💬", line: "Just hanging out on my planet!" },
    { id: "play", label: "Wanna play?", burst: "🎮", line: "Yes! Pick a game and I'll meet you there!" },
    { id: "secret", label: "Secret?", burst: "🤫", line: "Okay, but you have to keep it. My planet hums at night." }
  ];

  var phone = null;
  var callLayer = null;
  var stopRing = null;
  var ringTimer = 0;
  var dial = "";
  var voiceEnabled = true;
  var currentSpeechText = "";
  var cachedVoices = [];
  var speechUnlocked = false;

  function hasSpeech() {
    return typeof window !== "undefined" && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function";
  }

  function refreshVoices() {
    if (!hasSpeech()) {
      cachedVoices = [];
      return cachedVoices;
    }
    try {
      cachedVoices = window.speechSynthesis.getVoices() || [];
    } catch (err) {
      cachedVoices = [];
    }
    return cachedVoices;
  }

  function stopSpeaking() {
    if (!hasSpeech()) return;
    try { window.speechSynthesis.cancel(); } catch (err) { /* ignore */ }
  }

  function mutedNow() {
    return !!(window.AUSfx && window.AUSfx.isMuted && window.AUSfx.isMuted());
  }

  function tuneForProfile(profile) {
    if (voicesApi && voicesApi.tuneFor) {
      return voicesApi.tuneFor(profile && profile.id, profile && profile.name);
    }
    return { accent: "en-US", pitch: 1.05, rate: 1, slot: 0 };
  }

  function pickVoiceFor(profile) {
    var tune = tuneForProfile(profile);
    var list = cachedVoices.length ? cachedVoices : refreshVoices();
    if (voicesApi && voicesApi.pickVoice) return voicesApi.pickVoice(list, tune.accent, tune.slot);
    return null;
  }

  function unlockSpeech() {
    if (!hasSpeech()) return;
    refreshVoices();
    try {
      if (window.speechSynthesis.resume) window.speechSynthesis.resume();
      var warm = new window.SpeechSynthesisUtterance(" ");
      warm.volume = 0;
      warm.rate = 2;
      warm.pitch = 1;
      warm.lang = "en-US";
      var silent = voicesApi && voicesApi.pickVoice ? voicesApi.pickVoice(cachedVoices, "en-US", 0) : null;
      if (silent) warm.voice = silent;
      window.speechSynthesis.speak(warm);
      speechUnlocked = true;
    } catch (err) { /* ignore unlock errors */ }
  }

  /* Speaks after a tap unlocks the engine. Never used on page load. */
  function speakReply(profile, text, artNode) {
    if (!hasSpeech() || !text) return;
    if (mutedNow()) return;
    stopSpeaking();
    try {
      var utter = new window.SpeechSynthesisUtterance(text);
      var tune = tuneForProfile(profile);
      var chosen = pickVoiceFor(profile);
      utter.pitch = tune.pitch;
      utter.rate = tune.rate;
      utter.volume = 0.95;
      utter.lang = voicesApi && voicesApi.utterLang ? voicesApi.utterLang(chosen, tune.accent) : (tune.accent || "en-US");
      if (chosen) utter.voice = chosen;
      if (artNode) {
        utter.onstart = function () { artNode.classList.add("is-speaking"); };
        utter.onend = function () { artNode.classList.remove("is-speaking"); };
        utter.onerror = function () { artNode.classList.remove("is-speaking"); };
      }
      window.speechSynthesis.speak(utter);
    } catch (err) { /* ignore unsupported speech errors */ }
  }

  function maybeSpeak(profile, text, artNode) {
    if (!voiceEnabled) return;
    speakReply(profile, text, artNode);
  }

  function label(profile) {
    return store.formatWorldNumber(profile.worldNumber);
  }

  function fillPortrait(node, profile) {
    while (node.firstChild) node.removeChild(node.firstChild);
    if (profile && profile.portrait === "selfie" && profile.selfie) {
      var img = document.createElement("img");
      img.className = "au-selfie";
      img.alt = "";
      node.appendChild(img);
      img.src = profile.selfie;
      return;
    }
    if (draw) node.innerHTML = draw.portraitSvg(profile, (profile && profile.avatars) || []);
  }

  function allContacts() {
    var list = store.profiles().slice();
    var i;
    for (i = 0; i < PRETEND_PALS.length; i++) list.push(PRETEND_PALS[i]);
    return list;
  }

  function findNumber(digits) {
    var all = allContacts();
    var i;
    for (i = 0; i < all.length; i++) if (all[i].worldNumber === digits) return all[i];
    return null;
  }

  function silence() {
    if (ringTimer) {
      rootClear(ringTimer);
      ringTimer = 0;
    }
    if (stopRing) {
      stopRing();
      stopRing = null;
    }
  }

  function rootClear(id) {
    window.clearTimeout(id);
    window.clearInterval(id);
  }

  function startRing() {
    silence();
    if (mutedNow()) return;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    var ctx = new AudioCtx();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 523.25;
    gain.gain.value = 0.035;
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (ctx.resume) {
      try {
        var resumeP = ctx.resume();
        if (resumeP && resumeP.catch) resumeP.catch(function () {});
      } catch (errR) { /* ignore */ }
    }
    osc.start();
    var step = 0;
    var closed = false;
    var pulse = window.setInterval(function () {
      if (closed || ctx.state === "closed") return;
      try {
        step += 1;
        osc.frequency.value = step % 2 ? 659.25 : 523.25;
        gain.gain.value = step % 2 ? 0.025 : 0.04;
      } catch (err) { /* audio context closed */ }
    }, 380);
    stopRing = function () {
      closed = true;
      window.clearInterval(pulse);
      try { osc.stop(); } catch (err) { /* already stopped */ }
      try {
        if (ctx.state !== "closed") {
          var closeP = ctx.close();
          if (closeP && closeP.catch) closeP.catch(function () {});
        }
      } catch (err2) { /* already closed */ }
    };
  }

  function spawnBurst(stage, symbol) {
    if (!stage) return;
    var i;
    for (i = 0; i < 6; i++) {
      var sp = ui.el("span", "au-call-float", symbol);
      sp.style.left = (18 + Math.random() * 64) + "%";
      sp.style.animationDelay = (i * 0.07) + "s";
      stage.appendChild(sp);
      (function (node) {
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 1250);
      })(sp);
    }
  }

  function hangUp() {
    silence();
    stopSpeaking();
    currentSpeechText = "";
    if (callLayer && callLayer.parentNode) callLayer.parentNode.removeChild(callLayer);
    callLayer = null;
  }

  function replyLine(profile, item) {
    return (profile.replies && profile.replies[item.id]) || item.line;
  }

  function showCall(profile) {
    hangUp();
    unlockSpeech();
    startRing();
    callLayer = document.createElement("div");
    callLayer.className = "au-call";
    callLayer.setAttribute("role", "dialog");
    callLayer.setAttribute("aria-modal", "true");
    callLayer.setAttribute("aria-label", "Pretend video call");

    var body = ui.el("div", "au-call-body");
    var badge = ui.el("p", "au-call-badge", "Pretend call. Not a real phone.");
    var title = ui.el("h2", "au-modal-title", "Calling " + profile.name + "…");
    var who = ui.el("p", "au-profile-kicker", label(profile) + (profile.pretend ? " · Pretend pal" : ""));
    var stage = ui.el("div", "au-call-stage");
    var art = ui.el("div", "au-profile-art au-call-art au-ringing");
    fillPortrait(art, profile);
    stage.appendChild(art);

    var bubble = ui.el("p", "au-call-bubble", "Ringing…");
    var voiceBar = ui.el("div", "au-call-voice-bar");
    var talks = ui.el("div", "au-actions au-call-talks");
    var emotes = ui.el("div", "au-actions au-call-emotes");

    body.appendChild(badge);
    body.appendChild(title);
    body.appendChild(who);
    body.appendChild(stage);
    body.appendChild(bubble);
    if (hasSpeech()) body.appendChild(voiceBar);
    body.appendChild(talks);
    body.appendChild(emotes);

    var bar = ui.el("div", "au-modal-bar");
    var hang = ui.btn("au-btn au-hangup", "📵 Hang Up");
    hang.addEventListener("click", hangUp);
    bar.appendChild(hang);

    callLayer.appendChild(body);
    callLayer.appendChild(bar);
    document.body.appendChild(callLayer);

    function paintLiveLine(line, burst) {
      currentSpeechText = line;
      bubble.textContent = line;
      spawnBurst(stage, burst || "✨");
    }

    function bindReplyButtons(list, parent, kind) {
      var i;
      for (i = 0; i < list.length; i++) {
        (function (item) {
          var b = ui.btn("au-btn " + (kind === "talk" ? "au-talk-btn" : "au-emote-btn"), item.label);
          b.addEventListener("click", function () {
            if (window.AUSfx) window.AUSfx.play("emote");
            art.className = "au-profile-art au-call-art";
            void art.offsetWidth;
            art.className = "au-profile-art au-call-art is-waving";
            var line = replyLine(profile, item);
            paintLiveLine(line, item.burst);
            maybeSpeak(profile, line, art);
          });
          parent.appendChild(b);
        })(list[i]);
      }
    }

    ringTimer = window.setTimeout(function () {
      ringTimer = 0;
      silence();
      if (!callLayer) return;
      if (store && store.note) store.note("calls");
      if (window.AUSfx) window.AUSfx.play("emote");
      art.className = "au-profile-art au-call-art is-waving";
      title.textContent = "Connected with " + profile.name + "!";
      var greeting = profile.greeting || GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
      currentSpeechText = greeting;
      bubble.textContent = greeting;
      spawnBurst(stage, "✨");
      maybeSpeak(profile, greeting, art);

      if (hasSpeech()) {
        var hearBtn = ui.btn("au-btn au-voice-btn", "🔊 Hear " + profile.name);
        hearBtn.setAttribute("aria-label", "Hear " + profile.name + " speak this reply");
        hearBtn.addEventListener("click", function () {
          speakReply(profile, currentSpeechText || greeting, art);
        });
        var autoReplyVoice = ui.btn("au-btn au-voice-toggle" + (voiceEnabled ? " is-on" : ""), voiceEnabled ? "🔊 Reply voice: On" : "🔇 Reply voice: Off");
        autoReplyVoice.setAttribute("aria-pressed", voiceEnabled ? "true" : "false");
        autoReplyVoice.addEventListener("click", function () {
          voiceEnabled = !voiceEnabled;
          if (!voiceEnabled) stopSpeaking();
          autoReplyVoice.className = "au-btn au-voice-toggle" + (voiceEnabled ? " is-on" : "");
          autoReplyVoice.textContent = voiceEnabled ? "🔊 Reply voice: On" : "🔇 Reply voice: Off";
          autoReplyVoice.setAttribute("aria-pressed", voiceEnabled ? "true" : "false");
        });
        voiceBar.appendChild(hearBtn);
        voiceBar.appendChild(autoReplyVoice);
      }

      bindReplyButtons(TALKS, talks, "talk");
      bindReplyButtons(EMOTES, emotes, "emote");
    }, 1150);
  }

  function closePhone() {
    if (phone && phone.parentNode) phone.parentNode.removeChild(phone);
    phone = null;
    dial = "";
  }

  function paintPhone() {
    if (!phone) return;
    var body = phone.querySelector(".au-phone-body");
    var bar = phone.querySelector(".au-modal-bar");
    ui.clear(body);
    ui.clear(bar);
    body.appendChild(ui.el("h2", "au-modal-title", "📞 World Phone"));
    body.appendChild(ui.el("p", "au-profile-kicker", "Pretend call. Not a real phone. In-game World Numbers only."));
    var screen = ui.el("p", "au-phone-screen", "WORLD-" + (dial || "___"));
    body.appendChild(screen);
    var status = ui.el("p", "au-profile-kicker", "");
    body.appendChild(status);

    var pad = ui.el("div", "au-pin");
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "Call"];
    var i;
    for (i = 0; i < keys.length; i++) {
      (function (key) {
        var b = ui.btn("au-key" + (key === "Call" ? " au-key-call" : ""), key === "⌫" ? "Del" : key);
        b.setAttribute("aria-label", key === "⌫" ? "Delete digit" : key === "Call" ? "Call this pretend number" : key);
        b.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("tap");
          if (key === "⌫") dial = dial.slice(0, -1);
          else if (key === "Call") {
            if (dial.length < 3) {
              status.textContent = "Type a 3- or 4-digit pretend number.";
              return;
            }
            var who = findNumber(dial);
            if (!who) {
              status.textContent = "Nobody has that pretend number yet.";
              return;
            }
            showCall(who);
            return;
          } else if (dial.length < 4) dial += key;
          paintPhone();
        });
        pad.appendChild(b);
      })(keys[i]);
    }
    body.appendChild(pad);

    body.appendChild(ui.el("p", "au-profile-kicker au-section-kicker", "Contacts & Pretend Pals"));
    var all = allContacts();
    for (i = 0; i < all.length; i++) {
      (function (profile) {
        var row = ui.el("div", "au-phone-row");
        var art = ui.el("div", "au-profile-face");
        fillPortrait(art, profile);
        row.appendChild(art);
        var copy = ui.el("div", "au-profile-copy");
        var nameLine = ui.el("p", "au-profile-name");
        nameLine.appendChild(document.createTextNode(profile.name));
        if (profile.pretend) nameLine.appendChild(ui.el("span", "au-pal-tag", "Pretend"));
        copy.appendChild(nameLine);
        copy.appendChild(ui.el("p", "au-profile-line", label(profile)));
        row.appendChild(copy);
        var call = ui.btn("au-btn au-btn-main", "📞 Call");
        call.addEventListener("click", function () { showCall(profile); });
        row.appendChild(call);
        body.appendChild(row);
      })(all[i]);
    }

    var close = ui.btn("au-btn", "Close");
    close.addEventListener("click", closePhone);
    bar.appendChild(close);
  }

  function open() {
    if (phone) return;
    if (window.AUSfx) window.AUSfx.play("tap");
    refreshVoices();
    dial = "";
    phone = document.createElement("div");
    phone.className = "au-modal au-phone";
    phone.setAttribute("role", "dialog");
    phone.setAttribute("aria-modal", "true");
    phone.setAttribute("aria-label", "World Phone");
    phone.appendChild(ui.el("div", "au-modal-body au-phone-body"));
    phone.appendChild(ui.el("div", "au-modal-bar"));
    document.body.appendChild(phone);
    paintPhone();
  }

  function mount() {
    var btn = document.getElementById("world-phone");
    if (!btn) return;
    btn.setAttribute("aria-label", "World Phone, pretend calls only");
    btn.addEventListener("click", open);
    refreshVoices();
    if (hasSpeech()) {
      if (window.speechSynthesis.addEventListener) {
        window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") hangUp();
  });
  window.addEventListener("pagehide", hangUp);

  window.AUPhone = {
    mount: mount,
    open: open,
    call: showCall,
    hangUp: hangUp,
    pickVoice: function (accent, slot) {
      return voicesApi ? voicesApi.pickVoice(refreshVoices(), accent, slot) : null;
    },
    speechUnlocked: function () { return speechUnlocked; }
  };
})();
