/* Kid-friendly local scoreboard shared across Practice, Treasure Map, and
   Brain Breaks. Stored strictly in localStorage (never sent to any server). */
(function (root) {
  var CATEGORIES = ["math", "parsha", "language"];
  var META = {
    math: { label: "Math", emoji: "🔢" },
    parsha: { label: "Parsha", emoji: "📜" },
    language: { label: "Language", emoji: "💬" }
  };

  function categoryFor(subject) {
    var s = String(subject || "").toLowerCase();
    if (s === "math" || s === "words") return "math";
    if (s === "parsha") return "parsha";
    return "language";
  }

  function storageKey(kidId) {
    var id = String(kidId || "").trim().toLowerCase();
    if (!id && root.KIDS_CHAT && root.KIDS_CHAT.kid) id = String(root.KIDS_CHAT.kid).toLowerCase();
    return "arcade-scoreboard." + (id || "miriam");
  }

  function emptyBucket() {
    return { correct: 0, total: 0, streak: 0, best: 0 };
  }

  function emptyState() {
    return {
      math: emptyBucket(),
      parsha: emptyBucket(),
      language: emptyBucket(),
      streak: 0,
      best: 0
    };
  }

  function cleanCount(val) {
    var n = Math.floor(Number(val) || 0);
    return n < 0 ? 0 : n;
  }

  function normalize(raw) {
    var out = emptyState();
    if (!raw || typeof raw !== "object") return out;
    CATEGORIES.forEach(function (cat) {
      var got = raw[cat] && typeof raw[cat] === "object" ? raw[cat] : {};
      var total = cleanCount(got.total);
      var correct = Math.min(cleanCount(got.correct), total);
      var streak = Math.min(cleanCount(got.streak), correct);
      var best = Math.max(cleanCount(got.best), streak);
      out[cat] = { correct: correct, total: total, streak: streak, best: best };
    });
    out.streak = cleanCount(raw.streak);
    out.best = Math.max(cleanCount(raw.best), out.streak);
    return out;
  }

  function getStorage(override) {
    if (override) return override;
    try {
      if (typeof localStorage !== "undefined") return localStorage;
    } catch (err) {
      return null;
    }
    return null;
  }

  function load(kidId, storeOverride) {
    var store = getStorage(storeOverride);
    if (!store) return emptyState();
    try {
      var raw = JSON.parse(store.getItem(storageKey(kidId)) || "null");
      return normalize(raw);
    } catch (err) {
      return emptyState();
    }
  }

  function save(kidId, state, storeOverride) {
    var store = getStorage(storeOverride);
    if (!store) return;
    try {
      store.setItem(storageKey(kidId), JSON.stringify(normalize(state)));
    } catch (err) {
      /* Private mode can block storage; play continues smoothly. */
    }
  }

  function record(kidId, subject, isCorrect, storeOverride) {
    var state = load(kidId, storeOverride);
    var cat = categoryFor(subject);
    var bucket = state[cat];
    bucket.total += 1;
    if (isCorrect) {
      bucket.correct += 1;
      bucket.streak += 1;
      if (bucket.streak > bucket.best) bucket.best = bucket.streak;
      state.streak += 1;
      if (state.streak > state.best) state.best = state.streak;
    } else {
      bucket.streak = 0;
      state.streak = 0;
    }
    save(kidId, state, storeOverride);
    return state;
  }

  function totals(state) {
    var norm = normalize(state);
    var correct = 0;
    var total = 0;
    CATEGORIES.forEach(function (cat) {
      correct += norm[cat].correct;
      total += norm[cat].total;
    });
    return {
      correct: correct,
      total: total,
      streak: norm.streak,
      best: norm.best
    };
  }

  function reset(kidId, storeOverride) {
    var fresh = emptyState();
    save(kidId, fresh, storeOverride);
    return fresh;
  }

  function render(container, kidId, activeSubject, storeOverride) {
    if (!container || typeof document === "undefined") return null;
    var state = load(kidId, storeOverride);
    var all = totals(state);
    var activeCat = activeSubject ? categoryFor(activeSubject) : "";

    container.className = "sb-board";
    container.setAttribute("role", "status");
    container.setAttribute("aria-live", "polite");
    container.setAttribute("data-scoreboard", "1");
    container.innerHTML = "";

    var top = document.createElement("div");
    top.className = "sb-summary";

    var totalChip = document.createElement("span");
    totalChip.className = "sb-pill sb-total";
    totalChip.textContent = "⭐ " + all.correct + "/" + all.total;
    totalChip.setAttribute("data-sb-total", all.correct + "/" + all.total);
    top.appendChild(totalChip);

    var streakChip = document.createElement("span");
    streakChip.className = "sb-pill sb-streak" + (all.streak > 0 ? " is-hot" : "");
    streakChip.textContent = "🔥 " + all.streak + (all.best > 0 ? " (Best " + all.best + ")" : "");
    streakChip.setAttribute("data-sb-streak", String(all.streak));
    streakChip.setAttribute("data-sb-best", String(all.best));
    top.appendChild(streakChip);

    container.appendChild(top);

    var row = document.createElement("div");
    row.className = "sb-cats";
    CATEGORIES.forEach(function (cat) {
      var bucket = state[cat];
      var chip = document.createElement("span");
      chip.className = "sb-cat" + (activeCat === cat ? " is-active" : "");
      chip.setAttribute("data-sb-cat", cat);
      chip.setAttribute("data-sb-val", bucket.correct + "/" + bucket.total);
      chip.textContent = META[cat].emoji + " " + META[cat].label + " " + bucket.correct + "/" + bucket.total;
      row.appendChild(chip);
    });
    container.appendChild(row);
    return state;
  }

  root.KidsScoreboard = {
    CATEGORIES: CATEGORIES,
    categoryFor: categoryFor,
    storageKey: storageKey,
    emptyState: emptyState,
    load: load,
    save: save,
    record: record,
    totals: totals,
    reset: reset,
    render: render
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.KidsScoreboard;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
