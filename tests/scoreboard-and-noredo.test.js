/* Checks for scoreboard persistence, no-redo rounds, persistent seen rotation,
   and Practice keyword search.
   Run: node tests/scoreboard-and-noredo.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var Scoreboard = require("../questions/scoreboard.js");
require("../questions/math.js");
require("../questions/verbal.js");
require("../questions/english.js");
require("../questions/hebrew.js");
require("../questions/russian.js");
require("../questions/parsha.js");
require("../questions/shuffle.js");
var QuestionBank = require("../questions/bank.js");

require("../brain-break/schedule.js");
require("../brain-break/vocab.js");
require("../brain-break/parsha.js");
require("../brain-break/engine.js");
var BB = global.BBEngine;

function memoryStore() {
  var map = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; }
  };
}

/* 1. Scoreboard category mapping & storage key parity */
assert.strictEqual(Scoreboard.storageKey("Miriam"), "arcade-scoreboard.miriam");
assert.strictEqual(Scoreboard.storageKey("Miriam"), BB.scoreboardKey("Miriam"));
assert.strictEqual(Scoreboard.categoryFor("math"), "math");
assert.strictEqual(Scoreboard.categoryFor("words"), "math");
assert.strictEqual(Scoreboard.categoryFor("parsha"), "parsha");
assert.strictEqual(Scoreboard.categoryFor("hebrew"), "language");
assert.strictEqual(Scoreboard.categoryFor("russian"), "language");
assert.strictEqual(Scoreboard.categoryFor("english"), "language");
assert.strictEqual(Scoreboard.categoryFor("verbal"), "language");
assert.strictEqual(Scoreboard.categoryFor("translate"), "language");

/* 2. Scoreboard persistence, streak & best across categories */
var store = memoryStore();
Scoreboard.record("miriam", "math", true, store);
Scoreboard.record("miriam", "parsha", true, store);
Scoreboard.record("miriam", "hebrew", true, store);
var after3 = Scoreboard.load("miriam", store);
assert.strictEqual(after3.streak, 3);
assert.strictEqual(after3.best, 3);
assert.strictEqual(after3.math.correct, 1);
assert.strictEqual(after3.parsha.correct, 1);
assert.strictEqual(after3.language.correct, 1);

Scoreboard.record("miriam", "russian", false, store);
var afterWrong = Scoreboard.load("miriam", store);
assert.strictEqual(afterWrong.streak, 0, "wrong answer resets overall streak");
assert.strictEqual(afterWrong.best, 3, "best streak stays");
assert.strictEqual(afterWrong.language.streak, 0, "wrong answer resets category streak");
assert.strictEqual(afterWrong.language.best, 1, "category best stays");
assert.strictEqual(afterWrong.language.correct, 1);
assert.strictEqual(afterWrong.language.total, 2);

var totals = Scoreboard.totals(afterWrong);
assert.deepStrictEqual(totals, { correct: 3, total: 4, streak: 0, best: 3 });

/* Brain Break board helper matches the exact same schema */
var bbBoard = BB.recordBoard(afterWrong, "words", true);
assert.strictEqual(bbBoard.math.correct, 2);
assert.strictEqual(bbBoard.math.total, 2);
assert.strictEqual(bbBoard.streak, 1);
assert.strictEqual(bbBoard.best, 3);
assert.deepStrictEqual(BB.boardTotals(bbBoard), { correct: 4, total: 5, streak: 1, best: 3 });

/* 3. No-redo round state machine */
var round = BB.createRound([
  { id: "q1", subject: "math" },
  { id: "q2", subject: "words" },
  { id: "q3", subject: "parsha" }
], 3);
var replacements = 0;
function makeRepl(subj) {
  replacements += 1;
  return { id: "r" + replacements, subject: subj };
}

var s1 = BB.answerRound(round, false, makeRepl);
assert.strictEqual(s1.done, false, "wrong answer does not end round");
assert.strictEqual(round.correctEarned, 0);
assert.strictEqual(round.wrongCount, 1);
assert.strictEqual(round.questions.length, 4, "fresh replacement appended");
assert.strictEqual(round.questions[3].id, "r1");
assert.strictEqual(round.questions[3].subject, "math");
round.index += 1;

var s2 = BB.answerRound(round, true, makeRepl);
assert.strictEqual(s2.done, false);
round.index += 1;
var s3 = BB.answerRound(round, true, makeRepl);
assert.strictEqual(s3.done, false, "still needs 3 right answers");
assert.strictEqual(round.correctEarned, 2);
round.index += 1;
var fin = BB.answerRound(round, true, makeRepl);
assert.strictEqual(fin.done, true, "finishes once targetCorrect right answers earned");
assert.strictEqual(round.correctEarned, 3);
assert.strictEqual(round.wrongCount, 1);

/* Cap prevents infinite rounds */
var capped = BB.createRound([{ id: "c1", subject: "math" }], 1);
var c1 = BB.answerRound(capped, false, makeRepl);
assert.strictEqual(c1.done, false);
capped.index += 1;
var cappedEnd = BB.answerRound(capped, false, makeRepl);
assert.strictEqual(cappedEnd.done, true, "stops once maxQuestions reached");
assert.strictEqual(capped.questions.length, 2);

/* 4. Persistent seen ring in Brain Break */
var seen = BB.freshSeen();
var rng = BB.mulberry32(42);
var reading = BB.currentReading("2026-10-10");
var pickedIds = [];
for (var p = 0; p < 6; p++) {
  var avoid = BB.avoidFromSeen(seen, "parsha", 20);
  var pq = BB.pickParsha(1, rng, reading, avoid);
  assert.strictEqual(pickedIds.indexOf(pq.id), -1, "parsha repeated within deck: " + pq.id);
  pickedIds.push(pq.id);
  seen = BB.rememberSeen(seen, "parsha", pq.id, 40);
}
/* Next pick wraps without repeating the last question */
var lastId = pickedIds[pickedIds.length - 1];
var wrapped = BB.pickParsha(1, rng, reading, BB.avoidFromSeen(seen, "parsha", 20));
assert.notStrictEqual(wrapped.id, lastId, "cycle wrap must not repeat last parsha question");

/* 5. Keyword search in Practice QuestionBank */
var parshaHits = QuestionBank.search("Noach", 10);
assert.ok(parshaHits.length > 0, "search should find Noach questions");
assert.ok(parshaHits.some(function (h) { return h.subject === "parsha"; }));

var mathHits = QuestionBank.search("coins", 10);
assert.ok(mathHits.length > 0, "search should find math coins topic");
assert.ok(mathHits.some(function (h) { return h.kind === "topic" && h.subject === "math"; }));

/* Hebrew search works both with and without nikud */
var sampleHe = require("../questions/hebrew.js").filter(function (it) {
  return /[\u0591-\u05C7]/.test(it.answer) && /[\u05D0-\u05EA]/.test(it.answer);
})[0];
assert.ok(sampleHe, "expected a Hebrew question with nikud");
var hePlain = sampleHe.answer.replace(/[\u0591-\u05C7]/g, "").split(/\s+/)[0];
var heHits = QuestionBank.search(hePlain, 15);
assert.ok(heHits.length > 0, "Hebrew search without nikud should match: " + hePlain);
var heNikudHits = QuestionBank.search(sampleHe.answer, 15);
assert.ok(heNikudHits.length > 0, "Hebrew search with nikud should match: " + sampleHe.answer);

/* Russian search with ё */
var ruWithYo = require("../questions/russian.js").filter(function (it) {
  return /ё/.test(it.answer + " " + it.prompt);
})[0];
assert.ok(ruWithYo, "expected a Russian question with ё");
var yoWord = (ruWithYo.answer + " " + ruWithYo.prompt).split(/[\s.,?!()""']+/).filter(function (w) {
  return /ё/.test(w);
})[0];
assert.ok(QuestionBank.search(yoWord, 15).length > 0, "Russian search should match ё word: " + yoWord);

assert.strictEqual(QuestionBank.search("", 10).length, 0);
assert.strictEqual(QuestionBank.search("zzzznonexistentkeywordxyz", 10).length, 0);

/* 6. HTML/JS wiring smoke checks */
var practiceHtml = fs.readFileSync(path.join(__dirname, "../practice/index.html"), "utf8");
var practiceJs = fs.readFileSync(path.join(__dirname, "../practice/practice.js"), "utf8");
var levelHtml = fs.readFileSync(path.join(__dirname, "../level-test/index.html"), "utf8");
var bbJs = fs.readFileSync(path.join(__dirname, "../brain-break/brain-break.js"), "utf8");
assert.ok(practiceHtml.indexOf("scoreboard.js") !== -1);
assert.ok(levelHtml.indexOf("scoreboard.js") !== -1);
assert.ok(practiceJs.indexOf("practice-search") !== -1);
assert.ok(practiceJs.indexOf("KidsScoreboard.record") !== -1);
assert.ok(bbJs.indexOf("answerRound") !== -1);
assert.ok(bbJs.indexOf("recordBoard") !== -1);

console.log("Scoreboard, no-redo, seen rotation, and search checks passed.");
