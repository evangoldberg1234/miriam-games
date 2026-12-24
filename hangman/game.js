/* Miriam's Rainbow Balloon Cat Hangman
   Playful, kid-friendly Hangman where a smiling kitty floats with 6 rainbow balloons.
   Every round ends with a mandatory Brain Break (on both win and loss).
   Pure static JS; exports core logic for Node tests via module.exports. */
(function (root) {
  "use strict";

  var MAX_WRONG = 6;
  var SAVE_KEY = "miriam-hangman";
  var ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  var BALLOON_COLORS = ["#ff4d4d", "#ff9a1f", "#ffd60a", "#2ec45a", "#2f8cff", "#b14cff"];
  var WIN_WORDS = ["Purr-fect!", "Yay, Mimi!", "Rainbow win!", "You got it!", "Super reader!"];
  var LOSE_WORDS = ["Good try!", "So close!", "Nice guessing!", "Almost had it!"];
  var AUTO_BREAK_WIN_MS = 2200;
  var AUTO_BREAK_LOSE_MS = 2600;

  var wordsModule = (typeof module !== "undefined" && module.exports && typeof require === "function")
    ? require("./words.js")
    : root.HangmanWords;

  function defaultStats() {
    return {
      category: "all",
      difficulty: "easy",
      recentWords: [],
      solved: 0,
      played: 0,
      streak: 0,
      bestStreak: 0,
      level: 1
    };
  }

  function normalizeLetter(letter) {
    var s = String(letter || "").toUpperCase().trim();
    if (/^[A-Z]$/.test(s)) return s;
    return "";
  }

  function pickNextWord(pool, recentWords, random) {
    var list = Array.isArray(pool) ? pool : [];
    if (!list.length) return { entry: null, recent: Array.isArray(recentWords) ? recentWords.slice() : [] };
    var rng = typeof random === "function" ? random : Math.random;
    var recent = Array.isArray(recentWords) ? recentWords.slice() : [];
    var recentSet = {};
    var i;
    for (i = 0; i < recent.length; i++) recentSet[recent[i]] = true;

    var candidates = list.filter(function (entry) {
      return !recentSet[entry.word];
    });

    /* If Miriam played every word in this pool, rotate cleanly without repeating the last word */
    if (!candidates.length) {
      var lastWord = recent.length ? recent[recent.length - 1] : "";
      if (list.length > 1 && lastWord) {
        candidates = list.filter(function (entry) { return entry.word !== lastWord; });
      } else {
        candidates = list.slice();
      }
      recent = lastWord ? [lastWord] : [];
    }

    var idx = Math.floor(rng() * candidates.length);
    if (idx >= candidates.length) idx = candidates.length - 1;
    if (idx < 0) idx = 0;
    var chosen = candidates[idx];

    recent.push(chosen.word);
    var maxKeep = Math.max(1, Math.min(60, list.length - 1));
    if (list.length === 1) maxKeep = 1;
    if (recent.length > maxKeep) {
      recent = recent.slice(recent.length - maxKeep);
    }

    return { entry: chosen, recent: recent };
  }

  function createRound(entry, options) {
    var opts = options || {};
    var word = String((entry && entry.word) || "CAT").toUpperCase();
    var maxWrong = opts.maxWrong > 0 ? opts.maxWrong : MAX_WRONG;
    var level = Math.max(1, Math.round(Number(opts.level) || 1));
    return {
      word: word,
      category: (entry && entry.category) || "all",
      difficulty: (entry && entry.difficulty) || "easy",
      emoji: (entry && entry.emoji) || "🐱",
      hint: (entry && entry.hint) || "Guess the letters one by one!",
      guessed: [],
      wrong: [],
      maxWrong: maxWrong,
      status: "playing",
      hintUsed: false,
      level: level
    };
  }

  function isWordComplete(word, guessed) {
    var map = {};
    var i;
    for (i = 0; i < guessed.length; i++) map[guessed[i]] = true;
    for (i = 0; i < word.length; i++) {
      if (!map[word.charAt(i)]) return false;
    }
    return true;
  }

  function guessLetter(state, rawLetter) {
    var letter = normalizeLetter(rawLetter);
    if (!state || state.status !== "playing" || !letter) {
      return { state: state, result: "ignored", newlyRevealedCount: 0, letter: letter };
    }
    if (state.guessed.indexOf(letter) !== -1) {
      return { state: state, result: "ignored", newlyRevealedCount: 0, letter: letter };
    }

    var guessed = state.guessed.concat([letter]);
    var wrong = state.wrong.slice();
    var count = 0;
    var i;
    for (i = 0; i < state.word.length; i++) {
      if (state.word.charAt(i) === letter) count += 1;
    }

    var status = "playing";
    var result = "hit";
    if (count > 0) {
      if (isWordComplete(state.word, guessed)) {
        status = "won";
        result = "win";
      }
    } else {
      wrong.push(letter);
      if (wrong.length >= state.maxWrong) {
        status = "lost";
        result = "lose";
      } else {
        result = "miss";
      }
    }

    return {
      state: {
        word: state.word,
        category: state.category,
        difficulty: state.difficulty,
        emoji: state.emoji,
        hint: state.hint,
        guessed: guessed,
        wrong: wrong,
        maxWrong: state.maxWrong,
        status: status,
        hintUsed: state.hintUsed,
        level: state.level
      },
      result: result,
      newlyRevealedCount: count,
      letter: letter
    };
  }

  function useHint(state) {
    if (!state || state.hintUsed) return state;
    return {
      word: state.word,
      category: state.category,
      difficulty: state.difficulty,
      emoji: state.emoji,
      hint: state.hint,
      guessed: state.guessed.slice(),
      wrong: state.wrong.slice(),
      maxWrong: state.maxWrong,
      status: state.status,
      hintUsed: true,
      level: state.level
    };
  }

  function maskedWord(state) {
    var guessed = {};
    var i;
    for (i = 0; i < state.guessed.length; i++) guessed[state.guessed[i]] = true;
    var out = [];
    for (i = 0; i < state.word.length; i++) {
      var ch = state.word.charAt(i);
      out.push({ letter: ch, revealed: !!guessed[ch] });
    }
    return out;
  }

  function recordRoundResult(stats, won) {
    var base = Object.assign(defaultStats(), stats || {});
    base.played += 1;
    if (won) {
      base.solved += 1;
      base.streak += 1;
      if (base.streak > base.bestStreak) base.bestStreak = base.streak;
      base.level = Math.max(1, base.level + 1);
    } else {
      base.streak = 0;
      base.level = Math.max(1, base.level);
    }
    return base;
  }

  function loadStats(storage) {
    var store = storage || (typeof root !== "undefined" ? root.localStorage : null);
    var fresh = defaultStats();
    if (!store) return fresh;
    try {
      var raw = store.getItem(SAVE_KEY);
      if (!raw) return fresh;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fresh;
      if (typeof parsed.category === "string") fresh.category = parsed.category;
      if (typeof parsed.difficulty === "string") fresh.difficulty = parsed.difficulty;
      if (Array.isArray(parsed.recentWords)) {
        fresh.recentWords = parsed.recentWords.filter(function (w) { return typeof w === "string"; }).slice(-80);
      }
      fresh.solved = Math.max(0, Math.round(Number(parsed.solved) || 0));
      fresh.played = Math.max(0, Math.round(Number(parsed.played) || 0));
      fresh.streak = Math.max(0, Math.round(Number(parsed.streak) || 0));
      fresh.bestStreak = Math.max(fresh.streak, Math.round(Number(parsed.bestStreak) || 0));
      fresh.level = Math.max(1, Math.round(Number(parsed.level) || 1));
      return fresh;
    } catch (err) {
      return fresh;
    }
  }

  function saveStats(storage, stats) {
    var store = storage || (typeof root !== "undefined" ? root.localStorage : null);
    if (!store) return;
    try {
      store.setItem(SAVE_KEY, JSON.stringify({
        category: stats.category,
        difficulty: stats.difficulty,
        recentWords: stats.recentWords,
        solved: stats.solved,
        played: stats.played,
        streak: stats.streak,
        bestStreak: stats.bestStreak,
        level: stats.level
      }));
    } catch (err) {
      /* Private mode can block storage; the game still plays. */
    }
  }

  function triggerBrainBreak(won, level, breaksApi) {
    var breaks = breaksApi !== undefined ? breaksApi : root.JoyceBrainBreaks;
    if (!breaks || typeof breaks.levelEnd !== "function") {
      return Promise.resolve();
    }
    return breaks.levelEnd({ won: !!won, level: Math.max(1, Math.round(Number(level) || 1)) });
  }

  /* ---------- Playful Rainbow Balloon Cat SVG ---------- */
  var BALLOON_LAYOUT = [
    { cx: 68,  cy: 74,  rx: 21, ry: 25, color: "#ff4d4d", knotX: 74,  knotY: 98  },
    { cx: 108, cy: 48,  rx: 21, ry: 25, color: "#ff9a1f", knotX: 112, knotY: 73  },
    { cx: 155, cy: 36,  rx: 21, ry: 25, color: "#ffd60a", knotX: 155, knotY: 61  },
    { cx: 202, cy: 48,  rx: 21, ry: 25, color: "#2ec45a", knotX: 198, knotY: 73  },
    { cx: 242, cy: 74,  rx: 21, ry: 25, color: "#2f8cff", knotX: 236, knotY: 98  },
    { cx: 155, cy: 84,  rx: 20, ry: 24, color: "#b14cff", knotX: 155, knotY: 108 }
  ];

  function renderBalloonCatSvg(state, justPoppedIndex) {
    var wrongCount = state.wrong.length;
    var left = Math.max(0, state.maxWrong - wrongCount);
    var status = state.status;
    var i;

    var strings = [];
    var balloons = [];
    var sparkles = [];

    if (status === "lost") {
      /* Cozy rainbow parachute instead of a grim ending! */
      balloons.push(
        '<g class="hm-parachute">' +
          '<path d="M62 110 C62 34, 248 34, 248 110 Z" fill="#ffffff" stroke="#3a1d5c" stroke-width="4" />' +
          '<path d="M62 110 C62 34, 108 34, 108 110 Z" fill="#ff4d4d" opacity="0.88" />' +
          '<path d="M108 110 C108 34, 155 34, 155 110 Z" fill="#ffd60a" opacity="0.92" />' +
          '<path d="M155 110 C155 34, 202 34, 202 110 Z" fill="#2ec45a" opacity="0.88" />' +
          '<path d="M202 110 C202 34, 248 34, 248 110 Z" fill="#b14cff" opacity="0.88" />' +
          '<path d="M62 110 C62 34, 248 34, 248 110 Z" fill="none" stroke="#3a1d5c" stroke-width="4" stroke-linejoin="round" />' +
          '<line x1="74" y1="110" x2="138" y2="152" stroke="#3a1d5c" stroke-width="2.6" />' +
          '<line x1="120" y1="110" x2="144" y2="152" stroke="#3a1d5c" stroke-width="2.6" />' +
          '<line x1="190" y1="110" x2="166" y2="152" stroke="#3a1d5c" stroke-width="2.6" />' +
          '<line x1="236" y1="110" x2="172" y2="152" stroke="#3a1d5c" stroke-width="2.6" />' +
        '</g>'
      );
    } else {
      for (i = 0; i < BALLOON_LAYOUT.length; i++) {
        var b = BALLOON_LAYOUT[i];
        var popped = i < wrongCount;
        if (!popped) {
          strings.push(
            '<path d="M' + b.knotX + ' ' + b.knotY + ' Q' + ((b.knotX + 155) / 2) + ' 132 155 154" ' +
            'fill="none" stroke="#3a1d5c" stroke-width="2.4" stroke-linecap="round" opacity="0.72" />'
          );
          balloons.push(
            '<g class="hm-balloon" data-balloon="' + i + '">' +
              '<ellipse cx="' + b.cx + '" cy="' + b.cy + '" rx="' + b.rx + '" ry="' + b.ry + '" fill="' + b.color + '" stroke="#3a1d5c" stroke-width="3.5" />' +
              '<polygon points="' + (b.cx - 4) + ',' + (b.cy + b.ry - 1) + ' ' + (b.cx + 4) + ',' + (b.cy + b.ry - 1) + ' ' + b.cx + ',' + (b.cy + b.ry + 6) + '" fill="' + b.color + '" stroke="#3a1d5c" stroke-width="2.4" stroke-linejoin="round" />' +
              '<ellipse cx="' + (b.cx - 7) + '" cy="' + (b.cy - 8) + '" rx="5" ry="8" fill="#ffffff" opacity="0.58" transform="rotate(-18 ' + (b.cx - 7) + ' ' + (b.cy - 8) + ')" />' +
            '</g>'
          );
        } else if (i === justPoppedIndex) {
          balloons.push(
            '<g class="hm-pop-burst">' +
              '<circle cx="' + b.cx + '" cy="' + b.cy + '" r="8" fill="' + b.color + '" opacity="0.8" />' +
              '<line x1="' + (b.cx - 22) + '" y1="' + b.cy + '" x2="' + (b.cx - 10) + '" y2="' + b.cy + '" stroke="' + b.color + '" stroke-width="4" stroke-linecap="round" />' +
              '<line x1="' + (b.cx + 10) + '" y1="' + b.cy + '" x2="' + (b.cx + 22) + '" y2="' + b.cy + '" stroke="' + b.color + '" stroke-width="4" stroke-linecap="round" />' +
              '<line x1="' + b.cx + '" y1="' + (b.cy - 22) + '" x2="' + b.cx + '" y2="' + (b.cy - 10) + '" stroke="' + b.color + '" stroke-width="4" stroke-linecap="round" />' +
              '<line x1="' + b.cx + '" y1="' + (b.cy + 10) + '" x2="' + b.cx + '" y2="' + (b.cy + 22) + '" stroke="' + b.color + '" stroke-width="4" stroke-linecap="round" />' +
              '<line x1="' + (b.cx - 15) + '" y1="' + (b.cy - 15) + '" x2="' + (b.cx - 7) + '" y2="' + (b.cy - 7) + '" stroke="#3a1d5c" stroke-width="3" stroke-linecap="round" />' +
              '<line x1="' + (b.cx + 7) + '" y1="' + (b.cy + 7) + '" x2="' + (b.cx + 15) + '" y2="' + (b.cy + 15) + '" stroke="#3a1d5c" stroke-width="3" stroke-linecap="round" />' +
            '</g>'
          );
        }
      }
    }

    if (status === "won") {
      sparkles.push(
        '<text x="34" y="132" font-size="22" class="hm-sparkle-twinkle">✨</text>' +
        '<text x="256" y="128" font-size="22" class="hm-sparkle-twinkle">⭐</text>' +
        '<text x="48" y="42" font-size="20" class="hm-sparkle-twinkle">💖</text>' +
        '<text x="242" y="38" font-size="20" class="hm-sparkle-twinkle">🌈</text>'
      );
    }

    /* Kitty expression adapts sweetly to remaining balloons */
    var eyes;
    var mouth;
    if (status === "won") {
      eyes =
        '<path d="M137 167 Q142 160 147 167" fill="none" stroke="#3a1d5c" stroke-width="3.2" stroke-linecap="round" />' +
        '<path d="M163 167 Q168 160 173 167" fill="none" stroke="#3a1d5c" stroke-width="3.2" stroke-linecap="round" />';
      mouth = '<path d="M148 175 Q155 184 162 175" fill="#ff94b8" stroke="#3a1d5c" stroke-width="2.5" stroke-linecap="round" />';
    } else if (status === "lost") {
      eyes =
        '<circle cx="142" cy="166" r="4.2" fill="#3a1d5c" />' +
        '<circle cx="168" cy="166" r="4.2" fill="#3a1d5c" />' +
        '<circle cx="143.5" cy="164.5" r="1.4" fill="#fff" />' +
        '<circle cx="169.5" cy="164.5" r="1.4" fill="#fff" />';
      mouth = '<path d="M149 175 Q155 181 161 175" fill="none" stroke="#3a1d5c" stroke-width="2.6" stroke-linecap="round" />';
    } else if (left <= 2) {
      eyes =
        '<circle cx="142" cy="166" r="5" fill="#3a1d5c" />' +
        '<circle cx="168" cy="166" r="5" fill="#3a1d5c" />' +
        '<circle cx="143.5" cy="164" r="1.8" fill="#fff" />' +
        '<circle cx="169.5" cy="164" r="1.8" fill="#fff" />';
      mouth = '<ellipse cx="155" cy="177" rx="4.5" ry="5.5" fill="#ff94b8" stroke="#3a1d5c" stroke-width="2.3" />';
    } else if (left <= 4) {
      eyes =
        '<circle cx="142" cy="166" r="4.4" fill="#3a1d5c" />' +
        '<circle cx="168" cy="166" r="4.4" fill="#3a1d5c" />' +
        '<circle cx="143.5" cy="164.5" r="1.6" fill="#fff" />' +
        '<circle cx="169.5" cy="164.5" r="1.6" fill="#fff" />';
      mouth = '<path d="M150 176 Q155 173 160 176" fill="none" stroke="#3a1d5c" stroke-width="2.6" stroke-linecap="round" />';
    } else {
      eyes =
        '<circle cx="142" cy="166" r="4.3" fill="#3a1d5c" />' +
        '<circle cx="168" cy="166" r="4.3" fill="#3a1d5c" />' +
        '<circle cx="143.5" cy="164.5" r="1.5" fill="#fff" />' +
        '<circle cx="169.5" cy="164.5" r="1.5" fill="#fff" />';
      mouth = '<path d="M148 175 Q152 179 155 175 Q158 179 162 175" fill="none" stroke="#3a1d5c" stroke-width="2.6" stroke-linecap="round" />';
    }

    var stateClass = status === "won" ? "hm-state-won" : (status === "lost" ? "hm-state-lost" : "hm-state-playing");

    return (
      '<svg viewBox="0 0 310 260" class="' + stateClass + '" xmlns="http://www.w3.org/2000/svg">' +
        /* Soft fluffy cloud pillow at the bottom */
        '<g opacity="0.96">' +
          '<ellipse cx="155" cy="242" rx="92" ry="18" fill="#ffffff" stroke="#d5c6eb" stroke-width="3" />' +
          '<circle cx="102" cy="236" r="18" fill="#ffffff" />' +
          '<circle cx="136" cy="228" r="22" fill="#ffffff" />' +
          '<circle cx="176" cy="229" r="21" fill="#ffffff" />' +
          '<circle cx="208" cy="236" r="17" fill="#ffffff" />' +
          '<path d="M84 244 Q155 258 226 244" fill="none" stroke="#d5c6eb" stroke-width="2.5" stroke-linecap="round" />' +
        '</g>' +
        sparkles.join("") +
        '<g class="hm-float-group">' +
          strings.join("") +
          balloons.join("") +
          /* Rainbow tail */
          '<path d="M136 206 C112 204, 108 184, 122 182" fill="none" stroke="#b14cff" stroke-width="7" stroke-linecap="round" />' +
          '<path d="M136 206 C112 204, 108 184, 122 182" fill="none" stroke="#ffd60a" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="6 6" />' +
          /* Kitty paws holding strings */
          '<ellipse cx="138" cy="196" rx="10" ry="7" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3" transform="rotate(-15 138 196)" />' +
          '<ellipse cx="172" cy="196" rx="10" ry="7" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3" transform="rotate(15 172 196)" />' +
          /* Kitty body */
          '<ellipse cx="155" cy="200" rx="22" ry="20" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3.6" />' +
          '<ellipse cx="155" cy="203" rx="12" ry="11" fill="#ffe6f5" />' +
          /* Little feet */
          '<ellipse cx="143" cy="218" rx="9" ry="6" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3" />' +
          '<ellipse cx="167" cy="218" rx="9" ry="6" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3" />' +
          /* Cute bow tie */
          '<polygon points="155,187 146,182 146,192" fill="#ff4d94" stroke="#3a1d5c" stroke-width="2.2" stroke-linejoin="round" />' +
          '<polygon points="155,187 164,182 164,192" fill="#ff4d94" stroke="#3a1d5c" stroke-width="2.2" stroke-linejoin="round" />' +
          '<circle cx="155" cy="187" r="3" fill="#ffd60a" stroke="#3a1d5c" stroke-width="2" />' +
          /* Cat ears */
          '<polygon points="131,158 134,132 150,147" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3.6" stroke-linejoin="round" />' +
          '<polygon points="136,154 137,140 146,149" fill="#ffadd2" />' +
          '<polygon points="179,158 176,132 160,147" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3.6" stroke-linejoin="round" />' +
          '<polygon points="174,154 173,140 164,149" fill="#ffadd2" />' +
          /* Cat head */
          '<ellipse cx="155" cy="166" rx="28" ry="23" fill="#fff8ff" stroke="#3a1d5c" stroke-width="3.8" />' +
          /* Rosy cheeks */
          '<ellipse cx="134" cy="173" rx="5.5" ry="3.6" fill="#ff9cc4" opacity="0.72" />' +
          '<ellipse cx="176" cy="173" rx="5.5" ry="3.6" fill="#ff9cc4" opacity="0.72" />' +
          /* Whiskers */
          '<line x1="120" y1="168" x2="131" y2="170" stroke="#3a1d5c" stroke-width="2" stroke-linecap="round" />' +
          '<line x1="121" y1="175" x2="131" y2="174" stroke="#3a1d5c" stroke-width="2" stroke-linecap="round" />' +
          '<line x1="179" y1="170" x2="190" y2="168" stroke="#3a1d5c" stroke-width="2" stroke-linecap="round" />' +
          '<line x1="179" y1="174" x2="189" y2="175" stroke="#3a1d5c" stroke-width="2" stroke-linecap="round" />' +
          /* Eyes, nose, mouth */
          eyes +
          '<polygon points="152,171 158,171 155,175" fill="#ff66a3" stroke="#3a1d5c" stroke-width="1.6" stroke-linejoin="round" />' +
          mouth +
          /* Rainbow tuft on head */
          '<circle cx="155" cy="144" r="3.5" fill="#2f8cff" />' +
          '<circle cx="149" cy="146" r="2.8" fill="#ff9a1f" />' +
          '<circle cx="161" cy="146" r="2.8" fill="#2ec45a" />' +
        '</g>' +
      '</svg>'
    );
  }

  /* ---------- Browser Controller ---------- */
  function spawnConfetti(layer) {
    if (!layer) return;
    layer.innerHTML = "";
    var count = 34;
    var i;
    for (i = 0; i < count; i++) {
      var piece = document.createElement("span");
      piece.className = "hm-confetti-piece";
      piece.style.left = (Math.random() * 100).toFixed(1) + "%";
      piece.style.background = BALLOON_COLORS[i % BALLOON_COLORS.length];
      piece.style.animationDelay = (Math.random() * 0.45).toFixed(2) + "s";
      piece.style.setProperty("--dur", (1.5 + Math.random() * 1.1).toFixed(2) + "s");
      piece.style.setProperty("--drift", (Math.round((Math.random() - 0.5) * 140)) + "px");
      layer.appendChild(piece);
    }
    root.setTimeout(function () {
      layer.innerHTML = "";
    }, 3200);
  }

  function randomFromPage() {
    return Math.random;
  }

  function mountGame() {
    var app = document.getElementById("app");
    if (!app || !wordsModule) return;

    var audio = root.HangmanAudio;
    var stats = loadStats();
    var round = null;
    var hitCombo = 0;
    var justPoppedIndex = -1;
    var breakTimer = 0;
    var breakInFlight = false;
    var roundTicket = 0;

    var els = {
      solved: document.getElementById("stat-solved"),
      streak: document.getElementById("stat-streak"),
      best: document.getElementById("stat-best"),
      sound: document.getElementById("btn-sound"),
      catRow: document.getElementById("category-row"),
      diffRow: document.getElementById("difficulty-row"),
      catBadge: document.getElementById("category-badge"),
      dots: document.getElementById("balloon-dots"),
      scene: document.getElementById("balloon-scene"),
      status: document.getElementById("status-msg"),
      hintBtn: document.getElementById("btn-hint"),
      hintBox: document.getElementById("hint-box"),
      hintEmoji: document.getElementById("hint-emoji"),
      hintText: document.getElementById("hint-text"),
      word: document.getElementById("word-slots"),
      result: document.getElementById("result-banner"),
      resultEmoji: document.getElementById("result-emoji"),
      resultTitle: document.getElementById("result-title"),
      resultSub: document.getElementById("result-sub"),
      nextBtn: document.getElementById("btn-next"),
      keyboard: document.getElementById("keyboard"),
      confetti: document.getElementById("confetti-layer")
    };

    var keyButtons = {};

    function clearPendingBreak() {
      if (breakTimer) {
        root.clearTimeout(breakTimer);
        breakTimer = 0;
      }
    }

    function paintSoundBtn() {
      if (!els.sound || !audio) return;
      var muted = audio.isMuted();
      els.sound.textContent = muted ? "🔇" : "🔊";
      els.sound.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
      els.sound.setAttribute("aria-pressed", muted ? "true" : "false");
    }

    function renderPickers() {
      els.catRow.innerHTML = "";
      wordsModule.CATEGORIES.forEach(function (cat) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hm-pill-btn hm-cat-btn" + (stats.category === cat.id ? " is-active" : "");
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", stats.category === cat.id ? "true" : "false");
        btn.setAttribute("data-category", cat.id);
        var colorMap = {
          red: ["#ff4d4d", "#fff"],
          orange: ["#ff9a1f", "#fff"],
          yellow: ["#ffd60a", "#3a1d5c", "none"],
          green: ["#2ec45a", "#fff"],
          blue: ["#2f8cff", "#fff"],
          indigo: ["#5a4cff", "#fff"],
          violet: ["#b14cff", "#fff"]
        };
        var pair = colorMap[cat.color] || colorMap.violet;
        btn.style.setProperty("--pill-bg", pair[0]);
        btn.style.setProperty("--pill-fg", pair[1]);
        if (pair[2]) btn.style.setProperty("--pill-shadow", pair[2]);
        btn.textContent = cat.emoji + " " + cat.label;
        btn.addEventListener("click", function () {
          if (audio) { audio.unlock(); audio.playTap(); }
          if (stats.category === cat.id) return;
          stats.category = cat.id;
          saveStats(null, stats);
          renderPickers();
          if (round && round.status !== "playing") {
            openBrainBreakAndNext(round.status === "won", round.level, roundTicket);
            return;
          }
          startNewRound();
        });
        els.catRow.appendChild(btn);
      });

      els.diffRow.innerHTML = "";
      wordsModule.DIFFICULTIES.forEach(function (diff) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hm-pill-btn hm-diff-btn" + (stats.difficulty === diff.id ? " is-active" : "");
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", stats.difficulty === diff.id ? "true" : "false");
        btn.setAttribute("data-difficulty", diff.id);
        var label = document.createElement("span");
        label.textContent = diff.label;
        var range = document.createElement("span");
        range.className = "hm-diff-range";
        range.textContent = "· " + diff.range;
        btn.appendChild(label);
        btn.appendChild(range);
        btn.addEventListener("click", function () {
          if (audio) { audio.unlock(); audio.playTap(); }
          if (stats.difficulty === diff.id) return;
          stats.difficulty = diff.id;
          saveStats(null, stats);
          renderPickers();
          if (round && round.status !== "playing") {
            openBrainBreakAndNext(round.status === "won", round.level, roundTicket);
            return;
          }
          startNewRound();
        });
        els.diffRow.appendChild(btn);
      });
    }

    function buildKeyboard() {
      els.keyboard.innerHTML = "";
      keyButtons = {};
      ALPHABET.forEach(function (letter) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hm-key";
        btn.textContent = letter;
        btn.setAttribute("data-letter", letter);
        btn.setAttribute("aria-label", "Guess letter " + letter);
        btn.addEventListener("click", function () {
          handleGuess(letter);
        });
        els.keyboard.appendChild(btn);
        keyButtons[letter] = btn;
      });
    }

    function setStatus(text, tone) {
      els.status.textContent = text;
      els.status.className = "hm-status" + (tone ? " is-" + tone : "");
    }

    function renderRound() {
      if (!round) return;
      els.solved.textContent = String(stats.solved);
      els.streak.textContent = String(stats.streak);
      els.best.textContent = String(stats.bestStreak);

      var cat = wordsModule.categoryById(round.category);
      els.catBadge.textContent = cat.emoji + " " + cat.label;

      var left = Math.max(0, round.maxWrong - round.wrong.length);
      els.dots.innerHTML = "";
      els.dots.setAttribute("aria-label", left + " of " + round.maxWrong + " balloons left");
      var i;
      for (i = 0; i < round.maxWrong; i++) {
        var dot = document.createElement("span");
        dot.className = "hm-dot" + (i < round.wrong.length ? " is-popped" : "");
        dot.style.background = BALLOON_COLORS[i % BALLOON_COLORS.length];
        els.dots.appendChild(dot);
      }

      els.scene.innerHTML = renderBalloonCatSvg(round, justPoppedIndex);

      /* Hint display */
      if (round.hintUsed || round.status !== "playing") {
        els.hintBox.hidden = false;
        els.hintEmoji.textContent = round.emoji;
        els.hintText.textContent = round.hint;
        els.hintBtn.disabled = true;
        els.hintBtn.textContent = "💡 Hint shown";
      } else {
        els.hintBox.hidden = true;
        els.hintBtn.disabled = false;
        els.hintBtn.textContent = "💡 Hint";
      }

      /* Word slots */
      var slots = maskedWord(round);
      els.word.innerHTML = "";
      els.word.setAttribute(
        "aria-label",
        "Word with " + round.word.length + " letters: " +
        slots.map(function (s) { return s.revealed ? s.letter : "blank"; }).join(" ")
      );
      slots.forEach(function (s) {
        var span = document.createElement("span");
        span.className = "hm-slot";
        if (s.revealed) {
          span.classList.add("is-revealed");
          span.textContent = s.letter;
        } else if (round.status === "lost") {
          span.classList.add("is-missed");
          span.textContent = s.letter;
        } else {
          span.classList.add("is-blank");
          span.textContent = "_";
        }
        els.word.appendChild(span);
      });

      /* Keyboard button states */
      var finished = round.status !== "playing";
      ALPHABET.forEach(function (letter) {
        var btn = keyButtons[letter];
        if (!btn) return;
        var guessed = round.guessed.indexOf(letter) !== -1;
        var wrong = round.wrong.indexOf(letter) !== -1;
        btn.className = "hm-key";
        if (guessed && !wrong) btn.classList.add("is-hit");
        else if (wrong) btn.classList.add("is-miss");
        btn.disabled = guessed || finished;
      });

      /* Result banner */
      if (finished) {
        var won = round.status === "won";
        els.result.hidden = false;
        els.result.className = "hm-result" + (won ? "" : " is-loss");
        els.resultEmoji.textContent = round.emoji;
        if (won) {
          var cheer = WIN_WORDS[(stats.solved + stats.played) % WIN_WORDS.length];
          els.resultTitle.textContent = cheer + " It's " + round.word + "!";
          els.resultSub.textContent = "Great reading! Next up: a quick Brain Break.";
        } else {
          var kind = LOSE_WORDS[stats.played % LOSE_WORDS.length];
          els.resultTitle.textContent = kind + " The word was " + round.word + ".";
          els.resultSub.textContent = "Kitty landed safely on a cloud! Let's do a quick Brain Break.";
        }
      } else {
        els.result.hidden = true;
      }
    }

    function openBrainBreakAndNext(won, level, ticket) {
      if (breakInFlight || ticket !== roundTicket) return;
      clearPendingBreak();
      breakInFlight = true;
      els.nextBtn.disabled = true;
      els.nextBtn.textContent = "Opening Brain Break…";

      triggerBrainBreak(won, level).then(function () {
        breakInFlight = false;
        els.nextBtn.disabled = false;
        els.nextBtn.textContent = "Brain Break & Next Word →";
        if (ticket !== roundTicket) return;
        startNewRound();
      }, function () {
        breakInFlight = false;
        els.nextBtn.disabled = false;
        els.nextBtn.textContent = "Brain Break & Next Word →";
        if (ticket !== roundTicket) return;
        startNewRound();
      });
    }

    function startNewRound() {
      clearPendingBreak();
      breakInFlight = false;
      roundTicket += 1;
      justPoppedIndex = -1;
      hitCombo = 0;

      var pool = wordsModule.filterWords(stats.category, stats.difficulty);
      if (!pool.length) pool = wordsModule.WORDS;
      var picked = pickNextWord(pool, stats.recentWords, randomFromPage());
      stats.recentWords = picked.recent;
      saveStats(null, stats);

      round = createRound(picked.entry, {
        level: stats.level,
        maxWrong: MAX_WRONG
      });

      setStatus("Tap a letter to guess the " + round.word.length + "-letter word!", "");
      renderRound();
    }

    function handleGuess(letter) {
      if (!round || round.status !== "playing" || breakInFlight) return;
      if (document.querySelector(".bb-overlay")) return;
      if (audio) audio.unlock();

      var outcome = guessLetter(round, letter);
      if (outcome.result === "ignored") return;
      round = outcome.state;

      if (outcome.result === "hit") {
        hitCombo += 1;
        justPoppedIndex = -1;
        if (audio) audio.playHit(hitCombo);
        var bonus = outcome.newlyRevealedCount > 1 ? " ×" + outcome.newlyRevealedCount + "!" : "!";
        setStatus("Yay! Found " + outcome.letter + bonus, "hit");
        renderRound();
        return;
      }

      if (outcome.result === "miss") {
        justPoppedIndex = round.wrong.length - 1;
        if (audio) audio.playMiss();
        var left = round.maxWrong - round.wrong.length;
        var leftText = left === 1 ? "1 balloon left!" : left + " balloons left.";
        setStatus("Pop! No " + outcome.letter + ". " + leftText, "miss");
        renderRound();
        return;
      }

      if (outcome.result === "win") {
        justPoppedIndex = -1;
        var finishedLevel = round.level;
        stats = recordRoundResult(stats, true);
        saveStats(null, stats);
        if (audio) audio.playWin();
        spawnConfetti(els.confetti);
        setStatus("Hooray! You guessed " + round.word + "!", "win");
        renderRound();

        var winTicket = roundTicket;
        clearPendingBreak();
        breakTimer = root.setTimeout(function () {
          openBrainBreakAndNext(true, finishedLevel, winTicket);
        }, AUTO_BREAK_WIN_MS);
        return;
      }

      if (outcome.result === "lose") {
        justPoppedIndex = round.wrong.length - 1;
        var loseLevel = round.level;
        stats = recordRoundResult(stats, false);
        saveStats(null, stats);
        if (audio) audio.playLose();
        setStatus("Safe cloud landing! It was " + round.word + ".", "lose");
        renderRound();

        var loseTicket = roundTicket;
        clearPendingBreak();
        breakTimer = root.setTimeout(function () {
          openBrainBreakAndNext(false, loseLevel, loseTicket);
        }, AUTO_BREAK_LOSE_MS);
      }
    }

    /* Controls */
    els.hintBtn.addEventListener("click", function () {
      if (!round || round.status !== "playing" || round.hintUsed) return;
      if (audio) { audio.unlock(); audio.playHint(); }
      round = useHint(round);
      renderRound();
    });

    els.nextBtn.addEventListener("click", function () {
      if (!round || round.status === "playing") return;
      if (audio) { audio.unlock(); audio.playTap(); }
      openBrainBreakAndNext(round.status === "won", round.level, roundTicket);
    });

    if (els.sound && audio) {
      paintSoundBtn();
      els.sound.addEventListener("click", function () {
        audio.toggleMuted();
        paintSoundBtn();
      });
    }

    /* Physical keyboard support (desktop/iPad keyboard) */
    document.addEventListener("keydown", function (event) {
      if (!round) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (document.querySelector(".bb-overlay")) return;

      if (round.status !== "playing") {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openBrainBreakAndNext(round.status === "won", round.level, roundTicket);
        }
        return;
      }

      if (/^[a-zA-Z]$/.test(event.key)) {
        handleGuess(event.key);
      }
    });

    renderPickers();
    buildKeyboard();
    startNewRound();

    root.__hangman = {
      getState: function () { return round; },
      getStats: function () { return stats; },
      guess: handleGuess,
      showHint: function () {
        if (round && round.status === "playing" && !round.hintUsed) {
          round = useHint(round);
          renderRound();
        }
      },
      triggerNext: function () {
        if (round && round.status !== "playing") {
          openBrainBreakAndNext(round.status === "won", round.level, roundTicket);
        }
      }
    };
  }

  var api = {
    MAX_WRONG: MAX_WRONG,
    SAVE_KEY: SAVE_KEY,
    ALPHABET: ALPHABET,
    defaultStats: defaultStats,
    normalizeLetter: normalizeLetter,
    pickNextWord: pickNextWord,
    createRound: createRound,
    guessLetter: guessLetter,
    useHint: useHint,
    maskedWord: maskedWord,
    recordRoundResult: recordRoundResult,
    loadStats: loadStats,
    saveStats: saveStats,
    triggerBrainBreak: triggerBrainBreak,
    renderBalloonCatSvg: renderBalloonCatSvg
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MiriamHangman = api;

  if (root.document) {
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", mountGame);
    } else {
      mountGame();
    }
  }
})(typeof window !== "undefined" ? window : global);
