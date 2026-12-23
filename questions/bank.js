/* Puts the question files together. Load math.js and the subject
   files before this one. */
(function (root) {
  var shuffle = root.QShuffle;
  if (!shuffle && typeof require === "function") shuffle = require("./shuffle.js");

  var SUBJECTS = [
    { id: "math", title: "Math", emoji: "🔢", about: "Numbers and operations." },
    { id: "verbal", title: "Verbal", emoji: "📚", about: "Reading, words, and reasoning." },
    { id: "english", title: "English", emoji: "✏️", about: "Spelling and grammar." },
    { id: "hebrew", title: "Hebrew", emoji: "א", about: "Letters, nikud, words, and sentences." },
    { id: "russian", title: "Russian", emoji: "А", about: "Letters, words, and sentences." },
    { id: "parsha", title: "Parsha", emoji: "📜", about: "Torah stories and holidays." }
  ];

  /* Distinct prompts specFor can build at each level. Levels are large
     so Miriam works through a long deck before anything can repeat. */
  var MATH_POOL = { 1: 40, 2: 40, 3: 60, 4: 80, 5: 140, 6: 120, 7: 250, 8: 120, 9: 150, 10: 180 };

  function lists() {
    return {
      verbal: root.Q_VERBAL || [],
      english: root.Q_ENGLISH || [],
      hebrew: root.Q_HEBREW || [],
      russian: root.Q_RUSSIAN || [],
      parsha: root.Q_PARSHA || []
    };
  }

  function blockedItem(item, avoid) {
    if (!avoid || !item) return false;
    if (item.id && avoid[item.id] === true) return true;
    if (item.prompt && avoid[item.prompt] === true) return true;
    return false;
  }

  function isPrevious(item, avoid) {
    var last = avoid && avoid._last;
    if (!last || !last.length || !item) return false;
    var i;
    for (i = 0; i < last.length; i++) {
      if (last[i] && (last[i] === item.id || last[i] === item.prompt)) return true;
    }
    return false;
  }

  /* Prefer the exact level. If those are all in the avoid map, open
     the window to ±1 and then ±2 before allowing a repeat. The repeat
     fallback still skips the question just asked when another exists. */
  function closest(items, level, avoid) {
    avoid = avoid || {};
    var pool = [];
    var band;
    for (band = 0; band <= 2; band++) {
      pool = items.filter(function (item) {
        return Math.abs(item.level - level) <= band && !blockedItem(item, avoid);
      });
      if (pool.length) break;
    }
    if (!pool.length) {
      pool = items.filter(function (item) { return !isPrevious(item, avoid); });
      if (!pool.length) pool = items.slice();
    }
    var bestGap = 99;
    var i;
    for (i = 0; i < pool.length; i++) {
      var gap = Math.abs(pool[i].level - level);
      if (gap < bestGap) bestGap = gap;
    }
    return pool.filter(function (item) {
      return Math.abs(item.level - level) === bestGap;
    });
  }

  function shuffledCopy(item, rng) {
    var copy = {};
    var names = Object.keys(item);
    var i;
    for (i = 0; i < names.length; i++) copy[names[i]] = item[names[i]];
    copy.choices = shuffle(item.choices, rng);
    return copy;
  }

  function pick(subject, level, avoid, rng) {
    avoid = avoid || {};
    rng = rng || Math.random;
    level = Math.round(Number(level) || 1);
    var question = null;
    if (subject === "math") question = root.QMath.generateMath(level, rng, avoid);
    else {
      var pool = closest(lists()[subject] || [], level, avoid);
      if (pool.length) question = pool[Math.floor(rng() * pool.length)];
    }
    if (!question) return null;
    return shuffledCopy(question, rng);
  }

  function poolSize(subject, level) {
    level = Math.round(Number(level) || 1);
    if (level < 1) level = 1;
    if (level > 10) level = 10;
    if (subject === "math") return MATH_POOL[level];
    var items = lists()[subject] || [];
    var n = 0;
    var i;
    for (i = 0; i < items.length; i++) {
      if (items[i].level === level) n += 1;
    }
    return n || items.length || 1;
  }

  function recentLimit(subject, level) {
    var pool = poolSize(subject, level);
    if (pool <= 1) return 0;
    if (subject === "math") return Math.min(60, pool - 1);
    return pool - 1;
  }

  /* recentKeys is a flat ring: id, prompt, id, prompt, ...
     limit is a question count. Both keys of each question are avoided. */
  function avoidFromRecent(recentKeys, limit) {
    var avoid = {};
    var keys = recentKeys || [];
    var count = Math.max(0, limit) * 2;
    var slice = count ? keys.slice(Math.max(0, keys.length - count)) : [];
    var i;
    for (i = 0; i < slice.length; i++) {
      if (slice[i]) avoid[slice[i]] = true;
    }
    if (keys.length) {
      var tail = keys.slice(-2);
      var last = [];
      for (i = 0; i < tail.length; i++) if (tail[i]) last.push(tail[i]);
      if (last.length) avoid._last = last;
    }
    return avoid;
  }

  function rememberRecent(recentKeys, question, maxItems) {
    var ring = (recentKeys || []).slice();
    if (question && question.id != null && question.id !== "") ring.push(String(question.id));
    if (question && question.prompt && String(question.prompt) !== String(question.id)) {
      ring.push(String(question.prompt));
    }
    var cap = Math.max(8, Math.round(Number(maxItems) || 120));
    var max = cap * 2;
    if (ring.length > max) ring = ring.slice(ring.length - max);
    return ring;
  }

  function subjects() {
    var settings = root.KIDS_SETTINGS;
    if (!settings || !settings.subjects) return SUBJECTS.slice();
    var on = settings.subjects;
    var langs = settings.languages || [];
    return SUBJECTS.filter(function (item) {
      if (on[item.id] === false) return false;
      if (langs.length && item.id === "hebrew" && langs.indexOf("he") === -1) return false;
      if (langs.length && item.id === "russian" && langs.indexOf("ru") === -1) return false;
      if (langs.length && item.id === "english" && langs.indexOf("en") === -1) return false;
      return true;
    });
  }

  var MATH_TOPICS = [
    { level: 1, title: "Addition within 5 & Easy Stories", keys: "add addition plus sum story word problem within 5 easy" },
    { level: 2, title: "Subtraction within 6 & Basic Shapes", keys: "subtract subtraction minus difference shapes sides triangle square rectangle" },
    { level: 3, title: "Make a Ten & Skip Counting by 2s/10s", keys: "make 10 ten skip counting 2s 10s missing addend addition" },
    { level: 4, title: "Skip Counting by 5s, Coins & Corners", keys: "skip counting 5s money coins cents pennies nickels dimes shapes corners subtraction" },
    { level: 5, title: "Doubles, Place Value & Within 20", keys: "double near double place value tens ones within 20 mental math missing addend" },
    { level: 6, title: "Time, Quarters & Two-Digit No Regroup", keys: "time clock minutes money quarters cents skip counting 3s missing addend two digit" },
    { level: 7, title: "Regrouping, Digit Value & Making Change", keys: "regrouping carry borrow place value hundreds tens change money chain mental math" },
    { level: 8, title: "Equal Groups, Multiply 2s/5s/10s & Elapsed Time", keys: "multiply multiplication times equal groups elapsed time clock regrouping skip counting" },
    { level: 9, title: "Multiplication, Division & Perimeter", keys: "multiply multiplication division divide equal groups perimeter shapes rectangle square place value" },
    { level: 10, title: "Order of Operations, Fractions & Challenge", keys: "fractions half third quarter multiply missing factor 3-digit challenge enrichment word problem" }
  ];

  function stripNikud(text) {
    return String(text || "").replace(/[\u0591-\u05C7]/g, "");
  }

  function normSearch(text) {
    return stripNikud(text).toLowerCase().trim();
  }

  function search(query, limit) {
    var q = normSearch(query);
    if (!q) return [];
    var cap = Math.max(1, Math.min(50, Number(limit) || 20));
    var results = [];
    var tokens = q.split(/\s+/).filter(Boolean);
    var active = subjects().map(function (s) { return s.id; });

    function matchesAll(hay) {
      var n = normSearch(hay);
      for (var t = 0; t < tokens.length; t++) {
        if (n.indexOf(tokens[t]) === -1) return false;
      }
      return true;
    }

    if (active.indexOf("math") !== -1) {
      MATH_TOPICS.forEach(function (topic) {
        if (results.length >= cap) return;
        if (matchesAll(topic.title + " " + topic.keys + " math level " + topic.level)) {
          results.push({
            kind: "topic",
            subject: "math",
            level: topic.level,
            title: "Math · Level " + topic.level + ": " + topic.title,
            snippet: "Practice " + topic.title
          });
        }
      });
    }

    var allBanks = lists();
    Object.keys(allBanks).forEach(function (subject) {
      if (active.indexOf(subject) === -1) return;
      var items = allBanks[subject] || [];
      for (var i = 0; i < items.length && results.length < cap; i++) {
        var it = items[i];
        var hay = [subject, it.id, it.prompt, it.answer, it.explain].join(" ");
        if (matchesAll(hay)) {
          results.push({
            kind: "question",
            subject: subject,
            level: it.level,
            id: it.id,
            title: it.prompt,
            snippet: subject.charAt(0).toUpperCase() + subject.slice(1) + " · Level " + it.level,
            item: shuffledCopy(it, Math.random)
          });
        }
      }
    });

    return results;
  }

  root.QuestionBank = {
    get subjects() { return subjects(); },
    lists: lists,
    pick: pick,
    search: search,
    MATH_TOPICS: MATH_TOPICS,
    poolSize: poolSize,
    recentLimit: recentLimit,
    avoidFromRecent: avoidFromRecent,
    rememberRecent: rememberRecent
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.QuestionBank;
})(typeof globalThis !== "undefined" ? globalThis : this);
