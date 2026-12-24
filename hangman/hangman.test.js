/* Automated tests for Miriam's Rainbow Hangman.
   Run: node hangman/hangman.test.js */
"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");
var words = require("./words.js");
var hangman = require("./game.js");

/* ---------- 1. Word bank validity ---------- */
var seenWords = Object.create(null);
var diffMap = Object.create(null);
words.DIFFICULTIES.forEach(function (d) { diffMap[d.id] = d; });
var catIds = words.CATEGORIES.map(function (c) { return c.id; });

assert.ok(words.WORDS.length >= 120, "Expected generous word bank (>=120 words), got " + words.WORDS.length);
assert.ok(catIds.indexOf("all") !== -1, "All Mix category must exist");
assert.ok(words.DIFFICULTIES.length === 3, "Expected 3 difficulty tiers");

words.WORDS.forEach(function (entry, idx) {
  assert.strictEqual(typeof entry.word, "string", "Word #" + idx + " must be a string");
  assert.match(entry.word, /^[A-Z]+$/, "Word must be uppercase A-Z only: " + entry.word);
  assert.ok(!seenWords[entry.word], "Duplicate word found: " + entry.word);
  seenWords[entry.word] = true;

  assert.ok(catIds.indexOf(entry.category) !== -1 && entry.category !== "all", "Invalid category for " + entry.word + ": " + entry.category);
  var tier = diffMap[entry.difficulty];
  assert.ok(tier, "Invalid difficulty for " + entry.word + ": " + entry.difficulty);
  assert.ok(
    entry.word.length >= tier.minLen && entry.word.length <= tier.maxLen,
    "Word length mismatch for " + entry.word + " (" + entry.word.length + ") in " + entry.difficulty + " [" + tier.minLen + "-" + tier.maxLen + "]"
  );

  assert.strictEqual(typeof entry.hint, "string", "Hint missing for " + entry.word);
  assert.ok(entry.hint.trim().length >= 8, "Hint too short for " + entry.word);
  assert.ok(
    entry.hint.toUpperCase().indexOf(entry.word) === -1,
    "Hint should not give away the exact word: " + entry.word + " -> " + entry.hint
  );
  assert.strictEqual(typeof entry.emoji, "string", "Emoji missing for " + entry.word);
  assert.ok(entry.emoji.trim().length > 0, "Emoji empty for " + entry.word);
});

/* Every category x difficulty combination has plenty of words */
words.CATEGORIES.forEach(function (cat) {
  words.DIFFICULTIES.forEach(function (diff) {
    var pool = words.filterWords(cat.id, diff.id);
    assert.ok(pool.length >= 8, "Pool " + cat.id + "/" + diff.id + " too small: " + pool.length);
  });
});

/* ---------- 2. Win & loss state transitions ---------- */
var sample = { word: "KITTEN", category: "cats", difficulty: "medium", emoji: "🐈", hint: "A tiny baby cat." };
var r = hangman.createRound(sample, { level: 3 });
assert.strictEqual(r.status, "playing");
assert.strictEqual(r.maxWrong, 6);
assert.strictEqual(r.wrong.length, 0);

/* Correct repeated letter ("T" appears twice) */
var res = hangman.guessLetter(r, "t");
assert.strictEqual(res.result, "hit");
assert.strictEqual(res.newlyRevealedCount, 2);
r = res.state;
assert.strictEqual(r.wrong.length, 0);

/* Duplicate guess ignored */
var dup = hangman.guessLetter(r, "T");
assert.strictEqual(dup.result, "ignored");
assert.strictEqual(dup.state.guessed.length, 1);

/* Invalid input ignored */
assert.strictEqual(hangman.guessLetter(r, "7").result, "ignored");
assert.strictEqual(hangman.guessLetter(r, "").result, "ignored");

/* Hint flag */
assert.strictEqual(r.hintUsed, false);
r = hangman.useHint(r);
assert.strictEqual(r.hintUsed, true);

/* Complete the word -> win */
["K", "I", "E"].forEach(function (ch) {
  res = hangman.guessLetter(r, ch);
  assert.strictEqual(res.result, "hit");
  r = res.state;
});
res = hangman.guessLetter(r, "N");
assert.strictEqual(res.result, "win");
assert.strictEqual(res.state.status, "won");
assert.strictEqual(hangman.guessLetter(res.state, "Z").result, "ignored", "Finished round ignores guesses");

/* Masked word shows all revealed on win */
assert.ok(hangman.maskedWord(res.state).every(function (s) { return s.revealed; }));

/* Loss flow: 6 wrong guesses */
var loseRound = hangman.createRound(sample, { level: 2 });
var misses = ["Q", "Z", "X", "J", "V", "B"];
misses.forEach(function (ch, i) {
  var out = hangman.guessLetter(loseRound, ch);
  loseRound = out.state;
  if (i < 5) {
    assert.strictEqual(out.result, "miss");
    assert.strictEqual(loseRound.status, "playing");
  } else {
    assert.strictEqual(out.result, "lose");
    assert.strictEqual(loseRound.status, "lost");
  }
});
assert.strictEqual(loseRound.wrong.length, 6);
assert.strictEqual(hangman.guessLetter(loseRound, "K").result, "ignored");

/* SVG renders cleanly across playing, won, and lost states (no gallows imagery) */
[hangman.createRound(sample), res.state, loseRound].forEach(function (st) {
  var svg = hangman.renderBalloonCatSvg(st, 0);
  assert.ok(svg.indexOf("<svg") === 0 && svg.indexOf("</svg>") !== -1, "Expected valid SVG");
  assert.ok(svg.indexOf("hm-float-group") !== -1);
});

/* ---------- 3. No-repeat word rotation & persistence ---------- */
var miniPool = [
  { word: "CAT" },
  { word: "DOG" },
  { word: "OWL" }
];
var recent = [];
var seenPick = [];
for (var k = 0; k < 3; k++) {
  var pick = hangman.pickNextWord(miniPool, recent, function () { return 0; });
  assert.ok(pick.entry, "Should pick a word");
  assert.strictEqual(seenPick.indexOf(pick.entry.word), -1, "Repeated within full cycle: " + pick.entry.word);
  seenPick.push(pick.entry.word);
  recent = pick.recent;
}
/* Next cycle after exhausting the pool must NOT repeat the immediately preceding word */
var wrapPick = hangman.pickNextWord(miniPool, recent, function () { return 0; });
assert.notStrictEqual(wrapPick.entry.word, seenPick[seenPick.length - 1], "Back-to-back repeat occurred!");

/* Stats & streak tracking with mock localStorage */
var mem = {};
var mockStorage = {
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
  setItem: function (k, v) { mem[k] = String(v); }
};
var st = hangman.defaultStats();
st = hangman.recordRoundResult(st, true);
st = hangman.recordRoundResult(st, true);
assert.strictEqual(st.solved, 2);
assert.strictEqual(st.streak, 2);
assert.strictEqual(st.bestStreak, 2);
assert.strictEqual(st.level, 3);
st = hangman.recordRoundResult(st, false);
assert.strictEqual(st.solved, 2);
assert.strictEqual(st.played, 3);
assert.strictEqual(st.streak, 0);
assert.strictEqual(st.bestStreak, 2);
assert.strictEqual(st.level, 3);
st.recentWords = ["CAT", "DOG"];
hangman.saveStats(mockStorage, st);
var loaded = hangman.loadStats(mockStorage);
assert.deepStrictEqual(loaded.recentWords, ["CAT", "DOG"]);
assert.strictEqual(loaded.solved, 2);
assert.strictEqual(loaded.bestStreak, 2);

/* ---------- 4. Brain Break trigger on BOTH win and loss ---------- */
var calls = [];
var fakeBreaks = {
  levelEnd: function (opts) {
    calls.push(opts);
    return Promise.resolve();
  }
};

Promise.all([
  hangman.triggerBrainBreak(true, 4, fakeBreaks),
  hangman.triggerBrainBreak(false, 4, fakeBreaks)
]).then(function () {
  assert.strictEqual(calls.length, 2, "Brain Break should be triggered for both win and loss");
  assert.deepStrictEqual(calls[0], { won: true, level: 4 });
  assert.deepStrictEqual(calls[1], { won: false, level: 4 });

  /* ---------- 5. Static wiring checks ---------- */
  var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  assert.ok(html.indexOf("../settings.js") !== -1, "Must load settings.js");
  assert.ok(html.indexOf("../brain-break/brain-break.js") !== -1, "Must load brain-break.js");
  assert.ok(html.indexOf("../brain-break/brain-break.css") !== -1, "Must load brain-break.css");
  assert.ok(html.indexOf("../stars/stars.js") !== -1, "Must load stars.js");
  assert.ok(html.indexOf("/js/kid-switch.js") !== -1, "Must load kid-switch.js");
  assert.ok(html.indexOf("../index.html") !== -1, "Must have back-to-arcade link");
  assert.ok(!/https?:\/\//i.test(html.replace(/<!--[\s\S]*?-->/g, "")), "No external CDN URLs allowed in index.html");

  var src = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");
  assert.ok(src.indexOf("openBrainBreakAndNext(true,") !== -1, "Win flow must call openBrainBreakAndNext");
  assert.ok(src.indexOf("openBrainBreakAndNext(false,") !== -1, "Loss flow must call openBrainBreakAndNext");
  assert.ok(src.indexOf("breaks.levelEnd") !== -1, "Must call JoyceBrainBreaks.levelEnd");

  var gamesJs = fs.readFileSync(path.join(__dirname, "..", "games.js"), "utf8");
  assert.ok(gamesJs.indexOf('"hangman/index.html"') !== -1, "games.js must register hangman/index.html");

  console.log("Hangman checks passed (" + words.WORDS.length + " words, 0 duplicates, win/loss/rotation/Brain Break verified).");
}).catch(function (err) {
  console.error(err);
  process.exit(1);
});
