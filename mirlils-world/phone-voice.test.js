/* World Phone voice picker: accents stay English, never Russian by default. */
var assert = require("assert");
var voice = require("./phone-voice.js");

function v(name, lang, localService) {
  return { name: name, lang: lang, localService: localService !== false };
}

var mixed = [
  v("Milena", "ru-RU"),
  v("Yuri", "ru-RU"),
  v("Samantha", "en-US"),
  v("Daniel", "en-GB"),
  v("Tessa", "en-ZA"),
  v("Google Afrikaans", "af-ZA"),
  v("Karen", "en-AU")
];

var usPick = voice.pickVoice(mixed, "en-US", 0);
assert.ok(usPick, "en-US contact should get a voice");
assert.ok(/^en-US/i.test(usPick.lang), "en-US contact picks en-US, got " + usPick.lang);
assert.ok(!/^ru/i.test(usPick.lang), "en-US contact never picks ru-RU");

var usAlt = voice.pickVoice(mixed, "en-US", 1);
assert.ok(usAlt, "second en-US slot still gets a voice");
assert.ok(/^en(-|$)/i.test(String(usAlt.lang).replace("_", "-")), "second slot stays English");
assert.ok(!/^ru/i.test(usAlt.lang), "second slot never picks ru-RU");

var zaPick = voice.pickVoice(mixed, "en-ZA", 0);
assert.ok(zaPick, "SA contact should get a voice");
assert.strictEqual(zaPick.lang, "en-ZA", "SA contact prefers en-ZA when present");

var afOnly = [
  v("Milena", "ru-RU"),
  v("Google Afrikaans", "af-ZA"),
  v("Samantha", "en-US")
];
var afPick = voice.pickVoice(afOnly, "en-ZA", 0);
assert.ok(afPick, "SA contact falls back when en-ZA is missing");
assert.strictEqual(afPick.lang, "af-ZA", "SA contact uses af-ZA before en-US");
assert.ok(!/^ru/i.test(afPick.lang), "SA fallback never picks ru-RU");

var gbFallback = [
  v("Milena", "ru-RU"),
  v("Daniel", "en-GB"),
  v("Samantha", "en-US")
];
var gbPick = voice.pickVoice(gbFallback, "en-ZA", 0);
assert.ok(gbPick, "SA contact still speaks without ZA voices");
assert.ok(gbPick.lang === "en-GB" || gbPick.lang === "en-US", "SA fallback uses en-GB or en-US");
assert.ok(!/^ru/i.test(gbPick.lang), "SA en-GB fallback never picks ru-RU");

var russianOnly = [v("Milena", "ru-RU"), v("Yuri", "ru-RU")];
assert.strictEqual(voice.pickVoice(russianOnly, "en-US", 0), null, "never fall back to a Russian voice");
assert.strictEqual(voice.pickVoice(russianOnly, "en-ZA", 0), null, "SA never falls back to a Russian voice");
assert.strictEqual(voice.pickVoice([], "en-US", 0), null, "empty voice list returns null");

assert.strictEqual(voice.utterLang(null, "en-US"), "en-US");
assert.strictEqual(voice.utterLang(null, "en-ZA"), "en-ZA");
assert.strictEqual(voice.utterLang(v("Milena", "ru-RU"), "en-US"), "en-US", "blocked voice cannot set ru lang");
assert.strictEqual(voice.utterLang(v("Tessa", "en-ZA"), "en-ZA"), "en-ZA");

assert.strictEqual(voice.accentFor("pal-gumdrop"), "en-US");
assert.strictEqual(voice.accentFor("pal-crystal"), "en-US");
assert.strictEqual(voice.accentFor("pal-comet"), "en-US");
assert.strictEqual(voice.accentFor("pal-moss"), "en-ZA");
assert.strictEqual(voice.accentFor("profile-miriam"), "en-US");
assert.strictEqual(voice.accentFor("unknown-friend"), "en-US");

var gum = voice.tuneFor("pal-gumdrop", "Gumdrop");
var cry = voice.tuneFor("pal-crystal", "Crystal");
var com = voice.tuneFor("pal-comet", "Comet");
var mos = voice.tuneFor("pal-moss", "Moss");
assert.ok(gum.pitch !== cry.pitch || gum.rate !== cry.rate, "Gumdrop and Crystal sound different");
assert.ok(cry.pitch !== com.pitch || cry.rate !== com.rate, "Crystal and Comet sound different");
assert.ok(mos.accent === "en-ZA");
assert.ok(gum.accent === "en-US");

var customA = voice.tuneFor("profile-mimi", "Mimi");
var customB = voice.tuneFor("profile-leo", "Leo");
assert.strictEqual(customA.accent, "en-US");
assert.strictEqual(customB.accent, "en-US");
assert.ok(customA.pitch !== customB.pitch || customA.rate !== customB.rate, "custom profiles get distinct pitch/rate");

console.log("phone voice picker ok");
