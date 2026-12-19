/* Shared Brain Break for any game on the site.
   Include this script, then at the end of a level:
   JoyceBrainBreaks.levelEnd({ won: true, level: n }).then(continueGame);
   The promise resolves when the child taps Keep playing.
   There is no timer. Question difficulty uses the saved subject
   level plus a small nudge from the game level. */
(function () {
  var STORAGE_KEY = "joyce-brain-breaks";
  var waiters = [];
  var booted = false;
  var session = null;

  function whenReady(fn) {
    if (booted) fn();
    else waiters.push(fn);
  }

  function createSession() {
    var breakOpen = false;
    var openPromise = null;
    var finishBreak = null;
    var gameLevel = 1;
    var won = false;
    var state = loadState();
    repairKids();
    var liveCache = {};
    var returnPhase = "question";
    var overlay = null;
    var questions = [];
    var round = null;
    var qIndex = 0;
    var recorded = false;
    var owner = null;
    var phase = "players";
    var advanceTimer = 0;

    function kid(name) {
      if (!state[name]) state[name] = window.BBEngine.freshKid(name);
      if (!state[name].seen) state[name].seen = window.BBEngine.freshSeen();
      return state[name];
    }

    function loadBoard(name) {
      try {
        var raw = JSON.parse(localStorage.getItem(window.BBEngine.scoreboardKey(name)) || "null");
        return window.BBEngine.normalizeBoard(raw);
      } catch (err) {
        return window.BBEngine.emptyBoard();
      }
    }

    function saveBoard(name, board) {
      try {
        localStorage.setItem(window.BBEngine.scoreboardKey(name), JSON.stringify(window.BBEngine.normalizeBoard(board)));
      } catch (err) {
        /* Private mode can block storage. */
      }
    }

    function recordOnBoard(name, subject, correct) {
      var updated = window.BBEngine.recordBoard(loadBoard(name), subject, correct);
      saveBoard(name, updated);
      return updated;
    }

    function buildScoreboardEl(name, activeSubject) {
      var board = loadBoard(name);
      var all = window.BBEngine.boardTotals(board);
      var activeCat = activeSubject ? window.BBEngine.scoreboardCategory(activeSubject) : "";
      var wrap = document.createElement("div");
      wrap.className = "bb-board";
      wrap.setAttribute("role", "status");
      wrap.setAttribute("aria-live", "polite");
      wrap.setAttribute("data-scoreboard", "1");

      var top = document.createElement("div");
      top.className = "bb-board-row";
      var totalChip = document.createElement("span");
      totalChip.className = "bb-pill";
      totalChip.textContent = "⭐ " + all.correct + "/" + all.total;
      totalChip.setAttribute("data-sb-total", all.correct + "/" + all.total);
      top.appendChild(totalChip);
      var streakChip = document.createElement("span");
      streakChip.className = "bb-pill" + (all.streak > 0 ? " is-hot" : "");
      streakChip.textContent = "🔥 " + all.streak + (all.best > 0 ? " (Best " + all.best + ")" : "");
      streakChip.setAttribute("data-sb-streak", String(all.streak));
      top.appendChild(streakChip);
      wrap.appendChild(top);

      var cats = document.createElement("div");
      cats.className = "bb-board-row";
      [["math", "🔢 Math"], ["parsha", "📜 Parsha"], ["language", "💬 Language"]].forEach(function (pair) {
        var bucket = board[pair[0]];
        var chip = document.createElement("span");
        chip.className = "bb-cat" + (activeCat === pair[0] ? " is-active" : "");
        chip.setAttribute("data-sb-cat", pair[0]);
        chip.textContent = pair[1] + " " + bucket.correct + "/" + bucket.total;
        cats.appendChild(chip);
      });
      wrap.appendChild(cats);
      return wrap;
    }

    function save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        /* Private mode can block storage. The break still works. */
      }
    }

    function repairKids() {
      ["joyce", "miriam"].forEach(function (name) {
        var fresh = window.BBEngine.freshKid(name);
        var saved = state[name] || {};
        Object.keys(fresh).forEach(function (subject) {
          if (subject === "seen") return;
          var got = saved[subject] || {};
          fresh[subject] = {
            level: window.BBEngine.clampLevel(got.level == null ? fresh[subject].level : got.level, window.BBEngine.MAX[subject]),
            streak: Number(got.streak) || 0,
            missStreak: Number(got.missStreak) || 0,
            placed: !!got.placed,
            correctCount: Number(got.correctCount) || 0
          };
        });
        var savedSeen = saved.seen && typeof saved.seen === "object" ? saved.seen : window.BBEngine.freshSeen();
        fresh.seen = {
          math: Array.isArray(savedSeen.math) ? savedSeen.math.slice(-160) : [],
          words: Array.isArray(savedSeen.words) ? savedSeen.words.slice(-160) : [],
          translate: Array.isArray(savedSeen.translate) ? savedSeen.translate.slice(-160) : [],
          parsha: Array.isArray(savedSeen.parsha) ? savedSeen.parsha.slice(-160) : []
        };
        state[name] = fresh;
      });
    }

    function readingNow() {
      var key = window.BBEngine.iso(window.BBEngine.saturdayOnOrAfter(new Date()));
      if (Object.prototype.hasOwnProperty.call(liveCache, key)) {
        return liveCache[key] && liveCache[key] !== "pending" ? liveCache[key] : null;
      }
      var row = window.BBEngine.currentReading(new Date());
      if (!row) fetchHebcal(key);
      return row;
    }

    function fetchHebcal(key) {
      if (typeof fetch !== "function" || liveCache[key] === "pending") return;
      liveCache[key] = "pending";
      var url = "https://www.hebcal.com/hebcal?v=1&cfg=json&s=on&maj=on&start=" + key + "&end=" + key;
      fetch(url)
        .then(function (response) { return response.json(); })
        .then(function (data) {
          var row = window.BBEngine.readingFromHebcalItems(data && data.items, key);
          liveCache[key] = row || null;
        })
        .catch(function () {
          liveCache[key] = null;
        });
    }

    function levelFor(who, subject) {
      return window.BBEngine.effectiveLevel(who[subject].level, subject, gameLevel);
    }

    function seenKeyFor(question) {
      if (!question) return "";
      if (question.id) return String(question.id);
      return String(question.prompt || "");
    }

    function makeQuestion(subject, who, rng, reading) {
      var level = levelFor(who, subject);
      var avoid = window.BBEngine.avoidFromSeen(who.seen, subject, 120);
      var made;
      if (subject === "math") made = window.BBEngine.generateMath(level, rng, avoid);
      else if (subject === "words") made = window.BBEngine.generateWords(level, rng, avoid);
      else if (subject === "translate") {
        var pack = window.BBEngine.generateTranslate(level, rng, state.dirIndex || 0, avoid);
        state.dirIndex = pack.nextDirIndex;
        made = pack.question;
      } else {
        made = window.BBEngine.pickParsha(level, rng, reading, avoid);
      }
      if (made) {
        who.seen = window.BBEngine.rememberSeen(who.seen, subject, seenKeyFor(made), 160);
      }
      return made;
    }

    function buildQuestions(who) {
      var plan = window.BBEngine.subjectsForBreak(state.rotIndex || 0);
      state.rotIndex = plan.nextRot;
      var rng = window.BBEngine.mulberry32((Date.now() ^ ((state.rotIndex + 1) * 9973)) >>> 0);
      var reading = readingNow();
      if (reading === "pending") reading = null;
      var list = plan.subjects.map(function (subject) {
        return makeQuestion(subject, who, rng, reading);
      });
      round = window.BBEngine.createRound(list);
      return round.questions;
    }

    function refreshLaterQuestions() {
      if (!questions.length) return;
      var who = kid(state.player);
      var rng = window.BBEngine.mulberry32((Date.now() + 13) >>> 0);
      var reading = readingNow();
      if (reading === "pending") reading = null;
      var savedDir = state.dirIndex || 0;
      for (var i = qIndex + 1; i < questions.length; i++) {
        if (questions[i].subject === "translate") state.dirIndex = savedDir;
        questions[i] = makeQuestion(questions[i].subject, who, rng, reading);
        if (questions[i].subject !== "translate") state.dirIndex = savedDir;
      }
    }

    function choosePlayer(name) {
      state.player = name;
      kid(name);
      if (!questions.length) {
        questions = buildQuestions(kid(name));
        qIndex = 0;
        save();
        showQuestion();
        return;
      }
      refreshLaterQuestions();
      save();
      if (returnPhase === "reveal" || returnPhase === "done") phase = returnPhase;
      else phase = "question";
      render();
    }

    function startBreak(level) {
      if (breakOpen) return openPromise;
      gameLevel = Math.round(Number(level) || 1);
      if (gameLevel < 1) gameLevel = 1;
      breakOpen = true;
      questions = [];
      round = null;
      qIndex = 0;
      recorded = false;
      window.clearTimeout(advanceTimer);
      openPromise = new Promise(function (resolve) {
        finishBreak = resolve;
      });
      phase = state.player ? "question" : "players";
      if (state.player) {
        questions = buildQuestions(kid(state.player));
        save();
      }
      ensureOverlay();
      overlay.setAttribute("data-outcome", won ? "win" : "loss");
      render();
      return openPromise;
    }

    function levelEnd(opts) {
      opts = opts || {};
      won = !!opts.won;
      return startBreak(opts.level);
    }

    function endBreak() {
      window.clearTimeout(advanceTimer);
      breakOpen = false;
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null;
      var done = finishBreak;
      finishBreak = null;
      openPromise = null;
      if (done) done();
    }

    function ensureOverlay() {
      if (overlay) return;
      overlay = document.createElement("div");
      overlay.className = "bb-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Brain Break");
      document.body.appendChild(overlay);
    }

    function showQuestion() {
      recorded = false;
      owner = state.player;
      phase = "question";
      render();
    }

    function nextStep() {
      window.clearTimeout(advanceTimer);
      var targetDone = round && round.correctEarned >= round.targetCorrect;
      if (targetDone || qIndex >= questions.length - 1) {
        phase = "done";
        render();
        return;
      }
      qIndex += 1;
      if (round) round.index = qIndex;
      showQuestion();
    }

    function grade(correct) {
      if (recorded) return;
      recorded = true;
      var activeName = owner || state.player;
      var who = kid(activeName);
      var subject = questions[qIndex].subject;
      window.BBEngine.noteAnswer(who[subject], subject, correct);
      recordOnBoard(activeName, subject, correct);
      save();
    }

    function onChoice(button, question) {
      if (phase !== "question") return;
      if (button.disabled || recorded) return;
      var buttons = overlay.querySelectorAll(".bb-choice");
      var pickedRight = button.getAttribute("data-choice") === question.answer;
      grade(pickedRight);
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].disabled = true;
        if (buttons[i].getAttribute("data-choice") === question.answer) buttons[i].classList.add("right");
      }
      if (round) {
        var who = kid(owner || state.player);
        var rng = window.BBEngine.mulberry32((Date.now() ^ ((qIndex + 1) * 7919)) >>> 0);
        var reading = readingNow();
        if (reading === "pending") reading = null;
        round.index = qIndex;
        window.BBEngine.answerRound(round, pickedRight, function (subj) {
          var fresh = makeQuestion(subj, who, rng, reading);
          save();
          return fresh;
        });
        questions = round.questions;
      }
      if (pickedRight) {
        var note = overlay.querySelector(".bb-note");
        if (note) note.textContent = "Yes! Great job!";
        refreshBoardInCard(question.subject);
        advanceTimer = window.setTimeout(nextStep, 750);
        return;
      }
      button.classList.add("wrong");
      refreshBoardInCard(question.subject);
      phase = "reveal";
      var wrongNote = overlay.querySelector(".bb-note");
      if (wrongNote) wrongNote.textContent = "Nice try! The answer is " + question.answer + ". Fresh question next!";
      var card = overlay.querySelector(".bb-card");
      if (card) {
        var exp = document.createElement("p");
        exp.className = "bb-explain";
        exp.textContent = question.explain || "";
        card.appendChild(exp);
        var nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "bb-next";
        nextBtn.textContent = "Next question";
        nextBtn.addEventListener("click", nextStep);
        card.appendChild(nextBtn);
      }
      advanceTimer = window.setTimeout(nextStep, 2200);
    }

    function refreshBoardInCard(activeSubject) {
      if (!overlay) return;
      var old = overlay.querySelector("[data-scoreboard]");
      if (!old || !old.parentNode) return;
      old.parentNode.replaceChild(buildScoreboardEl(owner || state.player, activeSubject), old);
    }

    function speak(text, lang) {
      try {
        if (!window.speechSynthesis || !text) return;
        window.speechSynthesis.cancel();
        var utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang || "en-US";
        window.speechSynthesis.speak(utter);
      } catch (err) {
        /* No voice is fine. The word is still on the screen. */
      }
    }

    function scriptClass(text) {
      if (/[\u0590-\u05FF]/.test(text)) return "bb-he";
      if (/[\u0400-\u04FF]/.test(text)) return "bb-ru";
      return "";
    }

    function render() {
      if (!overlay) return;
      overlay.innerHTML = "";
      overlay.setAttribute("data-screen", phase);
      if (phase !== "question" && phase !== "reveal") {
        overlay.removeAttribute("data-subject");
        overlay.removeAttribute("data-answer");
      }
      var card = document.createElement("div");
      card.className = "bb-card";

      var top = document.createElement("div");
      top.className = "bb-top";
      var kicker = document.createElement("p");
      kicker.className = "bb-kicker";
      kicker.textContent = "Brain Break";
      top.appendChild(kicker);
      if (phase !== "players" || questions.length) {
        var switcher = document.createElement("button");
        switcher.type = "button";
        switcher.className = "bb-switch";
        var chatCfg = window.KIDS_CHAT || {};
        var whoName = state.player === "miriam" ? "Miriam"
          : (chatCfg.kid && state.player === chatCfg.kid) ? (chatCfg.kidName || "Player")
          : state.player === "joyce" ? "Joyce"
          : "Player";
        switcher.textContent = state.player ? whoName + " · switch" : "Switch player";
        switcher.addEventListener("click", function () {
          if (phase !== "players") returnPhase = phase;
          phase = "players";
          render();
        });
        top.appendChild(switcher);
      }
      card.appendChild(top);
      if (state.player && phase !== "players") {
        card.appendChild(buildScoreboardEl(state.player, questions[qIndex] ? questions[qIndex].subject : ""));
      }

      if (phase === "players") {
        var title = document.createElement("h2");
        title.className = "bb-title";
        title.textContent = "Who is playing?";
        var sub = document.createElement("p");
        sub.className = "bb-sub";
        sub.textContent = "Tap your name.";
        var players = document.createElement("div");
        players.className = "bb-players";
        var primaryId = (window.KIDS_CHAT && window.KIDS_CHAT.kid) || "joyce";
        var primaryName = (window.KIDS_CHAT && window.KIDS_CHAT.kidName) || "Joyce";
        players.appendChild(playerButton(primaryName, primaryId));
        if (primaryId !== "miriam") players.appendChild(playerButton("Miriam", "miriam"));
        card.appendChild(title);
        card.appendChild(sub);
        card.appendChild(players);
      } else if (phase === "done") {
        var emoji = document.createElement("div");
        emoji.className = "bb-done-emoji";
        emoji.textContent = "⭐ 🎉 ⭐";
        var doneTitle = document.createElement("h2");
        doneTitle.className = "bb-title";
        doneTitle.textContent = "Brain break complete!";
        var doneText = document.createElement("p");
        doneText.className = "bb-sub";
        doneText.textContent = won
          ? "You finished the level. Back to the game!"
          : "Good try. Back to the game!";
        var keep = document.createElement("button");
        keep.type = "button";
        keep.className = "bb-next";
        keep.textContent = "Keep playing";
        keep.addEventListener("click", endBreak);
        card.appendChild(emoji);
        card.appendChild(doneTitle);
        card.appendChild(doneText);
        card.appendChild(keep);
      } else {
        var question = questions[qIndex];
        overlay.setAttribute("data-subject", question.subject);
        overlay.setAttribute("data-answer", question.answer);
        var dots = document.createElement("ul");
        dots.className = "bb-progress";
        var target = round ? round.targetCorrect : questions.length;
        var earned = round ? round.correctEarned : qIndex;
        for (var d = 0; d < target; d++) {
          var dot = document.createElement("li");
          if (d < earned) dot.className = "on";
          dots.appendChild(dot);
        }
        card.appendChild(dots);
        var step = document.createElement("p");
        step.className = "bb-sub";
        step.textContent = labelFor(question) + " · " + earned + " of " + target + " right";
        card.appendChild(step);
        if (question.subject === "parsha" && question.weekTitle) {
          var week = document.createElement("p");
          week.className = "bb-week";
          week.textContent = "This week: " + question.weekTitle;
          card.appendChild(week);
        }
        var prompt = document.createElement("p");
        prompt.className = "bb-prompt" + (question.display === "equation" ? " bb-equation" : "");
        prompt.textContent = question.prompt;
        card.appendChild(prompt);
        if (question.word) {
          var word = document.createElement("div");
          word.className = "bb-word " + scriptClass(question.word);
          word.textContent = question.word;
          if (scriptClass(question.word) === "bb-he") word.setAttribute("dir", "rtl");
          card.appendChild(word);
          if (window.speechSynthesis) {
            var hear = document.createElement("button");
            hear.type = "button";
            hear.className = "bb-speak";
            hear.textContent = "Hear it";
            hear.addEventListener("click", function () {
              speak(question.speak || question.word, question.speakLang);
            });
            card.appendChild(hear);
          }
        }
        if (phase === "reveal") {
          var answer = document.createElement("p");
          answer.className = "bb-answer " + scriptClass(question.answer);
          answer.textContent = question.answer;
          if (scriptClass(question.answer) === "bb-he") answer.setAttribute("dir", "rtl");
          var explain = document.createElement("p");
          explain.className = "bb-explain";
          explain.textContent = question.explain;
          var got = document.createElement("button");
          got.type = "button";
          got.className = "bb-next";
          got.textContent = "Got it";
          got.addEventListener("click", nextStep);
          card.appendChild(answer);
          card.appendChild(explain);
          card.appendChild(got);
        } else {
          var choices = document.createElement("div");
          choices.className = "bb-choices";
          question.choices.forEach(function (choice) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "bb-choice " + scriptClass(choice);
            button.textContent = choice;
            button.setAttribute("data-choice", choice);
            if (scriptClass(choice) === "bb-he") button.setAttribute("dir", "rtl");
            button.addEventListener("click", function () {
              onChoice(button, question);
            });
            choices.appendChild(button);
          });
          var note = document.createElement("p");
          note.className = "bb-note";
          note.textContent = "";
          card.appendChild(choices);
          card.appendChild(note);
        }
      }

      overlay.appendChild(card);
    }

    function playerButton(label, name) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "bb-player" + (name === "miriam" ? " miriam" : "");
      button.textContent = label;
      button.addEventListener("click", function () {
        choosePlayer(name);
      });
      return button;
    }

    function labelFor(question) {
      if (question.subject === "math") return "Adding and subtracting";
      if (question.subject === "words") return "Word problem";
      if (question.subject === "translate") return "Word match";
      return "Torah portion";
    }

    function seedFromLevelTest(opts) {
      opts = opts || {};
      var name = opts.kid;
      if (name !== "joyce" && name !== "miriam") return { kid: name || "", plan: {}, skipped: true };
      var plan = window.BBEngine.seedPlan(opts.levels || {});
      window.BBEngine.applySeed(kid(name), plan);
      if (!state.player) state.player = name;
      save();
      return { kid: name, plan: plan };
    }

    return {
      levelEnd: levelEnd,
      seedFromLevelTest: seedFromLevelTest
    };
  }

  function loadState() {
    var empty = { player: null, rotIndex: 0, dirIndex: 0 };
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return empty;
      saved.rotIndex = Number(saved.rotIndex) || 0;
      saved.dirIndex = Number(saved.dirIndex) || 0;
      if (saved.player !== "joyce" && saved.player !== "miriam") saved.player = null;
      return saved;
    } catch (err) {
      return empty;
    }
  }

  function scriptBase() {
    var script = document.currentScript;
    if (script && script.src) return script.src.replace(/[^/]*$/, "");
    var tags = document.getElementsByTagName("script");
    for (var i = tags.length - 1; i >= 0; i--) {
      if (tags[i].src && /brain-break\.js$/.test(tags[i].src)) {
        return tags[i].src.replace(/[^/]*$/, "");
      }
    }
    return "brain-break/";
  }

  function loadScripts(files, done) {
    var base = scriptBase();
    var index = 0;
    function next() {
      if (index >= files.length) {
        done();
        return;
      }
      var tag = document.createElement("script");
      tag.src = base + files[index];
      index += 1;
      tag.onload = next;
      tag.onerror = next;
      document.head.appendChild(tag);
    }
    next();
  }

  window.JoyceBrainBreaks = {
    levelEnd: function (opts) {
      return new Promise(function (resolve) {
        whenReady(function () {
          if (!session) {
            resolve();
            return;
          }
          session.levelEnd(opts).then(resolve, resolve);
        });
      });
    },
    seedFromLevelTest: function (opts) {
      return new Promise(function (resolve) {
        whenReady(function () {
          if (!session) {
            resolve({ plan: {}, skipped: true });
            return;
          }
          resolve(session.seedFromLevelTest(opts));
        });
      });
    }
  };

  loadScripts(["schedule.js", "vocab.js", "parsha.js", "engine.js"], function () {
    if (window.BBEngine) session = createSession();
    booted = true;
    var queued = waiters.slice();
    waiters = [];
    queued.forEach(function (fn) { fn(); });
  });
})();
