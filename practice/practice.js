/* Extra questions at the saved level. A correct answer earns one star
   when the star ledger accepts it. Practice still runs if stars are locked
   or the server is not ready. */
(function () {
  var app = document.getElementById("app");
  var data = window.LevelStore.load();
  var cfg = window.KIDS_CHAT || {};
  var botName = cfg.botName || "your guide";
  var botEmoji = cfg.botEmoji || "⭐";
  var subject = null;
  var level = 5;

  function starsOn() {
    var feats = window.KIDS_SETTINGS && window.KIDS_SETTINGS.features;
    if (feats) return !!feats.stars;
    return !!(cfg.functionsUrl);
  }

  function fallbackLevel() {
    var settings = window.KIDS_SETTINGS;
    var n = settings && settings.levelTest && Number(settings.levelTest.startLevel);
    if (n >= 1 && n <= 10) return Math.round(n);
    return 5;
  }

  function practicePrice() {
    var prices = window.KIDS_SETTINGS && window.KIDS_SETTINGS.starPrices;
    if (prices && typeof prices.practice === "number") return prices.practice;
    return 1;
  }
  var current = null;
  var busy = false;
  var starNote = "";

  function savePractice() {
    data.practice[subject] = level;
    window.LevelStore.save(data);
  }

  function startLevel(id) {
    var saved = data.practice[id];
    if (saved == null && data.results[id]) saved = data.results[id].level;
    level = saved || fallbackLevel();
    subject = id;
    starNote = "";
    nextQuestion();
  }

  function ringKey(id, lv) {
    return id + ":" + lv;
  }

  function ringFor(id, lv) {
    if (!data.recent || typeof data.recent !== "object") data.recent = {};
    var k = ringKey(id, lv);
    if (!Array.isArray(data.recent[k])) data.recent[k] = [];
    return data.recent[k];
  }

  function showBoard(activeSubject) {
    if (!window.KidsScoreboard) return;
    var el = document.getElementById("sb-board");
    if (!el) {
      el = document.createElement("div");
      el.id = "sb-board";
      app.insertBefore(el, app.firstChild);
    }
    window.KidsScoreboard.render(el, cfg.kid, activeSubject);
  }

  function startTopic(hit) {
    if (!hit) return;
    subject = hit.subject;
    level = hit.level || fallbackLevel();
    starNote = "";
    if (hit.kind === "question" && hit.item) {
      current = hit.item;
      busy = false;
      var k = ringKey(subject, level);
      var ring = ringFor(subject, level);
      data.recent[k] = window.QuestionBank.rememberRecent(ring, current, Math.max(window.QuestionBank.poolSize(subject, level), 40));
      window.LevelStore.save(data);
      renderQuestion();
      return;
    }
    nextQuestion();
  }

  function nextQuestion() {
    var k = ringKey(subject, level);
    var ring = ringFor(subject, level);
    var limit = window.QuestionBank.recentLimit(subject, level);
    var avoid = window.QuestionBank.avoidFromRecent(ring, limit);
    current = window.QuestionBank.pick(subject, level, avoid, Math.random);
    busy = false;
    if (current) {
      var cap = Math.max(limit + 1, window.QuestionBank.poolSize(subject, level));
      data.recent[k] = window.QuestionBank.rememberRecent(ring, current, cap);
      window.LevelStore.save(data);
    }
    renderQuestion();
  }

  function renderSearch() {
    var wrap = document.createElement("div");
    wrap.className = "q-search-wrap";

    var bar = document.createElement("div");
    bar.className = "q-search-bar";

    var input = document.createElement("input");
    input.type = "search";
    input.className = "q-search-input";
    input.id = "practice-search";
    input.placeholder = "Search parsha, Hebrew, Russian, math...";
    input.setAttribute("aria-label", "Search questions or topics");
    input.setAttribute("enterkeyhint", "search");

    var clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "q-search-clear";
    clearBtn.setAttribute("aria-label", "Clear search");
    clearBtn.textContent = "×";
    clearBtn.hidden = true;

    bar.appendChild(input);
    bar.appendChild(clearBtn);
    wrap.appendChild(bar);

    var out = document.createElement("div");
    out.className = "q-search-results";
    out.id = "practice-search-results";
    wrap.appendChild(out);

    function drawResults() {
      var query = input.value.trim();
      clearBtn.hidden = !query;
      out.innerHTML = "";
      if (!query) return;
      var hits = window.QuestionBank.search(query, 12);
      if (!hits.length) {
        var none = document.createElement("p");
        none.className = "q-search-empty";
        none.textContent = "No matches yet. Try Noach, honey, cat, or coins!";
        out.appendChild(none);
        return;
      }
      hits.forEach(function (hit) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "q-search-hit";
        var t = document.createElement("span");
        t.className = "q-search-hit-title";
        t.textContent = hit.title;
        var m = document.createElement("span");
        m.className = "q-search-hit-meta";
        m.textContent = hit.snippet;
        btn.appendChild(t);
        btn.appendChild(m);
        btn.addEventListener("click", function () { startTopic(hit); });
        out.appendChild(btn);
      });
    }

    input.addEventListener("input", drawResults);
    clearBtn.addEventListener("click", function () {
      input.value = "";
      drawResults();
      input.focus();
    });

    return wrap;
  }

  function renderHome() {
    app.innerHTML = "";
    app.setAttribute("data-screen", "pick");
    showBoard("");
    var box = document.createElement("div");
    box.className = "mascot";
    var lead = starsOn()
      ? botName + " has extra questions. A right answer can earn " + practicePrice() + " star."
      : botName + " has extra questions. Play as many as you like.";
    if (starsOn() && practicePrice() !== 1) {
      lead = botName + " has extra questions. A right answer can earn " + practicePrice() + " stars.";
    }
    box.innerHTML = "<div class='mascot-face'>" + botEmoji + "</div><p>" + lead + "</p>";
    app.appendChild(box);
    if (window.QuestionBank.search) app.appendChild(renderSearch());
    var grid = document.createElement("div");
    grid.className = "map-grid";
    window.QuestionBank.subjects.forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "island";
      var at = data.practice[item.id] || (data.results[item.id] && data.results[item.id].level) || fallbackLevel();
      button.innerHTML = "<span>" + item.emoji + "</span><span>" + item.title + "</span><span class='badge'>Level " + at + "</span>";
      button.addEventListener("click", function () { startLevel(item.id); });
      grid.appendChild(button);
    });
    app.appendChild(grid);
  }

  function renderQuestion() {
    app.innerHTML = "";
    app.setAttribute("data-screen", "question");
    app.setAttribute("data-subject", subject);
    showBoard(subject);
    var meta = document.createElement("p");
    meta.className = "q-kicker";
    meta.textContent = "Level " + level + (starNote ? " · " + starNote : "");
    app.appendChild(meta);
    var card = document.createElement("div");
    card.className = "q-card";
    card.id = "q-card";
    app.appendChild(card);
    window.Ask.render(card, current, onChoice);
    var quit = document.createElement("button");
    quit.type = "button";
    quit.className = "quest-side";
    quit.textContent = "Pick another subject";
    quit.addEventListener("click", function () {
      savePractice();
      renderHome();
    });
    app.appendChild(quit);
  }

  function onChoice(choice) {
    if (busy) return;
    busy = true;
    var correct = choice === current.answer;
    window.Ask.lock(document.getElementById("q-card"), choice, current, correct);
    if (window.KidsScoreboard) {
      window.KidsScoreboard.record(cfg.kid, subject, correct);
      showBoard(subject);
    }
    var qid = current.id;
    var askedLevel = level;
    if (correct) level = Math.min(10, level + 1);
    else level = Math.max(1, level - 1);
    savePractice();
    var go = document.createElement("button");
    go.type = "button";
    go.className = "q-next";
    go.textContent = "Next question";
    go.addEventListener("click", nextQuestion);
    function showNext() {
      app.appendChild(go);
    }
    if (!correct || !window.KidsStars || !starsOn()) {
      starNote = correct ? "" : starNote;
      showNext();
      return;
    }
    window.KidsStars.earn({
      subject: subject,
      question_id: qid,
      answer: choice,
      level: askedLevel
    }).then(function (res) {
      if (res && res.ok) {
        starNote = "1 star earned";
        if (window.KidsStars.atCap(res)) starNote = starNote + " " + window.KidsStars.capMessage();
      } else {
        starNote = window.KidsStars.messageFor(res);
      }
      var note = document.querySelector("[data-note]");
      if (note && starNote) note.textContent = note.textContent + " " + starNote;
      showNext();
    });
  }

  renderHome();
  if (window.KidsStars && KidsStars.syncLevels) {
    KidsStars.syncLevels().then(function (res) {
      if (!res || res.source !== "server") return;
      if (app.getAttribute("data-screen") !== "pick") return;
      data = window.LevelStore.load();
      renderHome();
    }, function () { /* level sync stays quiet */ });
  }
})();
