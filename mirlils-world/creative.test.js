/* Unit tests for Mirlil's World Creative Studio: Palette, Search, Hair/Clothing catalog, and Skit Studio. */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var catalog = require("./catalog.js");
var palette = require("./palette.js");
var searchMod = require("./search.js");
var skits = require("./skits.js");
var store = require("./store.js");
var phoneVoice = require("./phone-voice.js");

function makeMockStorage() {
  var map = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; }
  };
}

/* ---- 1. Palette color math & custom color persistence ---- */
assert.strictEqual(palette.isValidHex("#fff"), true);
assert.strictEqual(palette.isValidHex("#FF6EC7"), true);
assert.strictEqual(palette.isValidHex("not-a-hex"), false);
assert.strictEqual(palette.normalizeHex("#F0A"), "#ff00aa");
assert.strictEqual(palette.normalizeHex("#12ABcd"), "#12abcd");
assert.strictEqual(palette.normalizeHex("blue"), "");

var sampleHsl = palette.hexToHsl("#ff5d8f");
var roundHex = palette.hslToHex(sampleHsl.h, sampleHsl.s, sampleHsl.l);
assert.ok(palette.isValidHex(roundHex), "HSL->Hex round-trip produces valid hex");
assert.strictEqual(palette.hslToHex(0, 100, 50), "#ff0000");
assert.strictEqual(palette.hslToHex(120, 100, 50), "#00ff00");
assert.strictEqual(palette.hslToHex(240, 100, 50), "#0000ff");
assert.strictEqual(palette.hslToHex(0, 0, 100), "#ffffff");
assert.strictEqual(palette.hslToHex(0, 0, 0), "#000000");

// resolveColor handles both catalog preset ids AND direct custom hex colors
assert.strictEqual(palette.resolveColor(catalog.hairColors, "violet", "#000000"), "#7b4bff");
assert.strictEqual(palette.resolveColor(catalog.hairColors, "#12ab34", "#000000"), "#12ab34");
assert.strictEqual(palette.resolveColor(catalog.skins, "#AbC", "#000000"), "#aabbcc");
assert.strictEqual(palette.resolveColor(catalog.clothColors, "unknown", "#ff5d8f"), "#ff5d8f");

// Custom saved colors in localStorage (deduped, capped, removable)
var palStore = makeMockStorage();
var initialColors = palette.loadCustomColors(palStore);
assert.ok(initialColors.length >= 3, "seeds starter custom colors");
palette.saveCustomColor("#112233", "Midnight", palStore);
palette.saveCustomColor("#112233", "Midnight Again", palStore);
var afterSave = palette.loadCustomColors(palStore);
assert.strictEqual(afterSave[0].hex, "#112233");
assert.strictEqual(afterSave[0].label, "Midnight Again");
assert.strictEqual(afterSave.filter(function (c) { return c.hex === "#112233"; }).length, 1, "dedupes hex");

for (var i = 0; i < 30; i++) {
  var hHex = "#" + ("0" + i.toString(16)).slice(-2) + "88cc";
  palette.saveCustomColor(hHex, "C" + i, palStore);
}
assert.ok(palette.loadCustomColors(palStore).length <= palette.MAX_SAVED, "caps saved custom colors");
palette.removeCustomColor("#112233", palStore);
assert.strictEqual(palette.loadCustomColors(palStore).filter(function (c) { return c.hex === "#112233"; }).length, 0);

/* ---- 2. Catalog expanded Haircut & Clothing options ---- */
["waves", "bangs", "layered", "pixie", "ponytail", "bob", "long", "curly", "puffs", "bun", "braids"].forEach(function (h) {
  assert.ok(catalog.byId(catalog.hairs, h), "haircut exists: " + h);
});
["none", "straight", "side", "curtain", "wispy"].forEach(function (b) {
  assert.ok(catalog.byId(catalog.bangs, b), "bangs option exists: " + b);
});
["tee", "sweater", "blouse", "crop", "tank", "sparkleTee"].forEach(function (t) {
  assert.ok(catalog.byId(catalog.tops, t), "top exists: " + t);
});
["jeans", "skirt", "tutu", "shorts", "joggers"].forEach(function (bt) {
  assert.ok(catalog.byId(catalog.bottoms, bt), "bottom exists: " + bt);
});
["denim", "cardigan", "bomber", "vest", "capelet"].forEach(function (jk) {
  assert.ok(catalog.byId(catalog.jackets, jk), "jacket exists: " + jk);
});
["sneakers", "boots", "flats", "sandals", "stars"].forEach(function (sh) {
  assert.ok(catalog.byId(catalog.shoes, sh), "shoe exists: " + sh);
});
var blank = catalog.blankAvatar();
assert.strictEqual(blank.hairLength, 1);
assert.strictEqual(blank.hairVolume, 1);
assert.strictEqual(blank.bangs, "none");
assert.strictEqual(blank.shoeStyle, "sneakers");

/* ---- 3. Search index, multi-word matching, and category filters ---- */
var seeded = store.seed();
var index = searchMod.buildIndex(catalog, seeded, skits.PALS, skits.PRELOADED_SKITS);
assert.ok(index.length > 50, "rich search index built");

var hairHits = searchMod.search(index, "waves");
assert.ok(hairHits.some(function (x) { return x.id === "hair-waves"; }), "finds waves haircut");

var jacketHits = searchMod.search(index, "denim jacket");
assert.ok(jacketHits.some(function (x) { return x.id === "jacket-denim"; }), "finds denim jacket with multi-word query");

var palHits = searchMod.search(index, "moss");
assert.ok(palHits.some(function (x) { return x.type === "people" && x.title === "Moss"; }), "finds pretend pal Moss");

var worldHits = searchMod.search(index, "candy", { filter: "worlds" });
assert.ok(worldHits.length > 0 && worldHits.every(function (x) { return x.type === "worlds"; }), "world filter scopes results");

var triviaHits = searchMod.search(index, "rings", { filter: "trivia" });
assert.ok(triviaHits.some(function (x) { return x.answer && /Saturn/i.test(x.answer); }), "finds in-world trivia answer");

var skitHits = searchMod.search(index, "rainbow moon", { filter: "skits" });
assert.ok(skitHits.some(function (x) { return x.id === "skit-skit-moon-adventure"; }), "finds saved skit");

/* ---- 4. Skit Studio normalization, storage & voice picker compatibility ---- */
assert.ok(skits.BACKDROPS.length >= 7);
assert.ok(skits.POSES.length >= 6);
assert.ok(skits.STARTER_LINES.length >= 6);
assert.ok(skits.PRELOADED_SKITS.length >= 2);

var normalized = skits.normalizeSkit({
  title: "  My Test Skit  ",
  backdrop: "invalid-world",
  cast: ["a1"], // too few -> auto-padded to MIN_CAST (2)
  beats: [{ speaker: 99, line: "Hello!", pose: "bad-pose" }] // too few -> padded to MIN_BEATS (2)
});
assert.strictEqual(normalized.title, "My Test Skit");
assert.strictEqual(normalized.backdrop, "candy");
assert.strictEqual(normalized.cast.length, 2);
assert.strictEqual(normalized.beats.length, 2);
assert.strictEqual(normalized.beats[0].speaker, 1, "speaker clamped to cast range");
assert.strictEqual(normalized.beats[0].pose, "wave", "invalid pose falls back safely");

var skitStore = makeMockStorage();
var loaded0 = skits.loadSkits(skitStore);
assert.strictEqual(loaded0.length, skits.PRELOADED_SKITS.length);
var saved = skits.saveSkit({
  id: "custom-1",
  title: "Sparkle Show",
  backdrop: "crystal",
  cast: ["seed-luna", "pal-crystal", "pal-moss"],
  beats: [
    { speaker: 0, line: "Crystal cave time!", pose: "sparkle" },
    { speaker: 2, line: "Howzit! Lekker!", pose: "wave" },
    { speaker: 1, line: "Yay!", pose: "cheer" }
  ]
}, skitStore);
assert.strictEqual(saved.id, "custom-1");
assert.strictEqual(skits.loadSkits(skitStore)[0].title, "Sparkle Show");
skits.removeSkit("custom-1", skitStore);
assert.strictEqual(skits.loadSkits(skitStore).filter(function (s) { return s.id === "custom-1"; }).length, 0);

// Voice tune stays strictly English (en-US / en-ZA), never Russian
var mockVoices = [
  { name: "Milena", lang: "ru-RU", localService: true },
  { name: "Samantha", lang: "en-US", localService: true },
  { name: "Tessa", lang: "en-ZA", localService: true }
];
var mossTune = phoneVoice.tuneFor("pal-moss", "Moss");
var mossVoice = phoneVoice.pickVoice(mockVoices, mossTune.accent, mossTune.slot);
assert.strictEqual(mossVoice.lang, "en-ZA");
var gumTune = phoneVoice.tuneFor("pal-gumdrop", "Gumdrop");
var gumVoice = phoneVoice.pickVoice(mockVoices, gumTune.accent, gumTune.slot);
assert.strictEqual(gumVoice.lang, "en-US");

/* ---- 5. Static safety checks (zero external CDNs, zero fetch, no spacebar search) ---- */
var files = ["palette.js", "search.js", "skits.js", "people.js", "draw.js", "catalog.js", "game.js", "index.html", "game.css"];
files.forEach(function (rel) {
  var src = fs.readFileSync(path.join(__dirname, rel), "utf8");
  var stripped = rel === "draw.js" ? src.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, "") : src;
  assert.strictEqual(stripped.indexOf("http://"), -1, rel + " has no http://");
  assert.strictEqual(stripped.indexOf("https://"), -1, rel + " has no https://");
  assert.strictEqual(stripped.indexOf("fetch("), -1, rel + " has no fetch(");
});
var searchSrc = fs.readFileSync(path.join(__dirname, "search.js"), "utf8");
assert.ok(searchSrc.indexOf('key === " "') === -1 && searchSrc.indexOf("code === 'Space'") === -1, "Search does not hijack Space bar");
var skitsSrc = fs.readFileSync(path.join(__dirname, "skits.js"), "utf8");
assert.ok(/var\s+voiceOn\s*=\s*false/.test(skitsSrc), "Skit voice defaults to OFF (never autoplays)");
assert.ok(skitsSrc.indexOf("speechSynthesis.cancel") !== -1, "Skit cancels speech cleanly");

console.log("creative studio checks ok");
