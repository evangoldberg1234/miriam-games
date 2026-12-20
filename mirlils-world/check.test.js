/* Avatar Universe checks: maze, Face ID options, and the page wire. */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var maze = require("./maze.js");
var face = require("./face.js");
var selfie = require("./selfie.js");
var catalog = require("./catalog.js");
var store = require("./store.js");

function mulberry32(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

[7, 9, 11].forEach(function (size) {
  var n;
  for (n = 1; n <= 8; n++) {
    var cells = maze.carve(size, size, mulberry32(n * 17 + size));
    assert.strictEqual(cells.length, size * size);
    assert.strictEqual(
      maze.reachableCount(cells, size, size),
      size * size,
      size + " maze seed " + n + " is fully connected"
    );
  }
});

assert.strictEqual(
  face.sha256Hex("abc"),
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
);

var hash = face.pinHash("1234", "salt");
assert.notStrictEqual(hash, "1234");
assert.ok(face.checkPin({ pinSalt: "salt", pinHash: hash }, "1234"));
assert.ok(!face.checkPin({ pinSalt: "salt", pinHash: hash }, "9999"));
assert.ok(!face.checkPin({ pinSalt: "salt", pinHash: hash }, "12"));

var challenge = new Uint8Array(32);
var userId = new Uint8Array([1, 2, 3, 4]);
var created = face.createOptions("mimi.goldberghq.com", challenge, userId, "Luna");
assert.strictEqual(created.publicKey.rp.name, "Mirlil's World");
assert.strictEqual(created.publicKey.rp.id, "mimi.goldberghq.com");
assert.strictEqual(created.publicKey.authenticatorSelection.authenticatorAttachment, "platform");
assert.strictEqual(created.publicKey.authenticatorSelection.userVerification, "required");
assert.strictEqual(created.publicKey.challenge, challenge);

var raw = new Uint8Array([9, 8, 7, 6]);
var got = face.getOptions(challenge, raw);
assert.strictEqual(got.publicKey.userVerification, "required");
assert.strictEqual(got.publicKey.allowCredentials.length, 1);
assert.strictEqual(got.publicKey.allowCredentials[0].type, "public-key");
assert.strictEqual(got.publicKey.allowCredentials[0].id, raw);
assert.ok(!face.isLocked({ name: "Luna" }));
assert.ok(face.isLocked({ lock: { on: true, pinHash: hash, pinSalt: "salt" } }));

var seeded = store.seed();
seeded.avatars.forEach(function (avatar) {
  assert.ok(catalog.byId(catalog.skins, avatar.skin), avatar.skin);
  assert.ok(catalog.byId(catalog.hairs, avatar.hair), avatar.hair);
  assert.ok(catalog.byId(catalog.eyes, avatar.eyes), avatar.eyes);
  assert.ok(!avatar.lock, "starters are unlocked");
});
seeded.houses.forEach(function (house) {
  house.items.forEach(function (item) {
    assert.ok(item.c >= 0 && item.c < 4 && item.r >= 0 && item.r < 3, item.kind);
    assert.ok(catalog.byId(catalog.furniture, item.kind), item.kind);
  });
});

var root = path.join(__dirname, "..");
var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var games = fs.readFileSync(path.join(root, "games.js"), "utf8");
var faceSrc = fs.readFileSync(path.join(__dirname, "face.js"), "utf8");
var arcade = fs.readFileSync(path.join(__dirname, "arcade.js"), "utf8");
assert.ok(games.indexOf('href: "mirlils-world/index.html"') !== -1);
assert.ok(games.indexOf("Mirlil's World") !== -1);
assert.ok(html.indexOf('href="../index.html"') !== -1);
assert.ok(html.indexOf("../brain-break/brain-break.js") !== -1);
assert.ok(html.indexOf("../stars/stars.js") !== -1);
assert.ok(html.indexOf("../settings.js") !== -1);
assert.ok(html.indexOf("style-level.js") === -1);
assert.ok(html.indexOf("http://") === -1);
assert.ok(html.indexOf("https://") === -1);
assert.ok(faceSrc.indexOf("isUserVerifyingPlatformAuthenticatorAvailable") !== -1);
assert.ok(faceSrc.indexOf("Mirlil's World") !== -1);
assert.ok(faceSrc.indexOf("fetch(") === -1);
assert.ok(faceSrc.indexOf("XMLHttpRequest") === -1);
assert.ok(arcade.indexOf("JoyceBrainBreaks.levelEnd") !== -1);
assert.ok(arcade.indexOf("SPACE / JUMP") !== -1);
assert.ok(arcade.indexOf("event.preventDefault()") !== -1);
var world = fs.readFileSync(path.join(__dirname, "world3d.js"), "utf8");
assert.ok(world.indexOf("SPACE / JUMP") !== -1);
assert.ok(world.indexOf("event.preventDefault()") !== -1);
assert.ok(arcade.indexOf("won: !!won") !== -1);

var migrated = store.normalizeBook({
  avatars: [{ id: "a1", name: "Ada" }],
  houses: [{ id: "h1", name: "Den" }],
  planets: [],
  games: []
});
assert.strictEqual(migrated.profiles.length, 1);
assert.strictEqual(migrated.profiles[0].name, "Miriam");
assert.strictEqual(migrated.profiles[0].avatars[0].name, "Ada");
assert.strictEqual(migrated.activeId, "profile-miriam");
assert.ok(catalog.byId(catalog.presets, "preset-star"));

var miriamCount = store.profile().avatars.length;
var friend = store.createProfile({
  name: "Mimi",
  bio: "Likes moons",
  badge: "moon",
  theme: "ocean",
  portrait: "preset-moon"
});
assert.strictEqual(friend.name, "Mimi");
assert.strictEqual(friend.avatars.length, 0);
assert.strictEqual(store.stats(friend).houses, 0);
assert.strictEqual(store.profile().id, friend.id);
store.switchProfile("profile-miriam");
assert.strictEqual(store.profile().name, "Miriam");
assert.strictEqual(store.profile().avatars.length, miriamCount);
store.switchProfile(friend.id);
assert.ok(store.removeProfile(friend.id));
assert.strictEqual(store.profile().name, "Miriam");
assert.strictEqual(store.profile().avatars.length, miriamCount);
assert.ok(!store.removeProfile("profile-miriam"));
assert.strictEqual(store.pretendDigits("call 555-0199 now"), "5550");
assert.strictEqual(store.pretendDigits("12"), "");
assert.strictEqual(store.formatWorldNumber("101"), "WORLD-101");
assert.ok(/^WORLD-\d{3,4}$/.test(store.formatWorldNumber(store.profile().worldNumber)));
var phoneSrc = fs.readFileSync(path.join(__dirname, "phone.js"), "utf8");
assert.ok(phoneSrc.indexOf("tel:") === -1);
assert.ok(phoneSrc.indexOf("facetime:") === -1);
assert.ok(phoneSrc.indexOf("fetch(") === -1);
assert.ok(phoneSrc.indexOf("AudioContext") !== -1);
assert.strictEqual(store.scoreTotal(store.profile().scores, "builds"), 17);
assert.strictEqual(store.scoreTotal(store.profile().scores, "overall"), 17);
assert.strictEqual(store.scoreTotal(store.profile().scores, "explore"), 0);
store.note("jumps");
store.note("visits");
store.note("calls");
assert.strictEqual(store.profile().scores.jumps, 1);
assert.strictEqual(store.scoreTotal(store.profile().scores, "explore"), 2);
assert.strictEqual(store.scoreTotal(store.profile().scores, "calls"), 1);
assert.strictEqual(store.scoreTotal(store.profile().scores, "overall"), 20);
var scored = store.normalizeBook({
  profiles: [{ id: "p-score", name: "Ada", scores: { builds: -4, jumps: "no", calls: 3 } }]
});
assert.strictEqual(scored.profiles[0].scores.builds, 0);
assert.strictEqual(scored.profiles[0].scores.jumps, 0);
assert.strictEqual(scored.profiles[0].scores.calls, 3);
var ranked = store.rankRows([
  { id: "b", name: "B", score: 5, you: false },
  { id: "a", name: "A", score: 5, you: true },
  { id: "c", name: "C", score: 9, you: false }
]);
assert.strictEqual(ranked[0].id, "c");
assert.strictEqual(ranked[1].id, "a");
assert.strictEqual(ranked[2].id, "b");
var boardSrc = fs.readFileSync(path.join(__dirname, "leaderboard.js"), "utf8");
assert.ok(boardSrc.indexOf("fetch(") === -1);
assert.ok(boardSrc.indexOf("http") === -1);
assert.ok(boardSrc.indexOf("localStorage") === -1);

var wide = selfie.squareCrop(400, 300);
assert.strictEqual(wide.side, 300);
assert.strictEqual(wide.sx, 50);
assert.strictEqual(wide.sy, 0);
var tall = selfie.squareCrop(200, 500);
assert.strictEqual(tall.side, 200);
assert.strictEqual(tall.sx, 0);
assert.strictEqual(tall.sy, 150);
assert.ok(!selfie.isSelfieUrl("https://example.com/pic.jpg"));
assert.ok(!selfie.isSelfieUrl("data:image/png;base64,aaaa"));

var jpeg = "data:image/jpeg;base64," + new Array(50).join("a");
var kept = store.normalizeBook({
  profiles: [{
    id: "p-photo",
    name: "Ada",
    portrait: "selfie",
    selfie: jpeg,
    avatars: [],
    houses: [],
    planets: [],
    games: []
  }]
});
assert.strictEqual(kept.profiles[0].selfie, jpeg);
assert.strictEqual(kept.profiles[0].portrait, "selfie");
var remote = store.normalizeBook({
  profiles: [{
    id: "p-remote",
    name: "Bea",
    portrait: "selfie",
    selfie: "https://example.com/pic.jpg",
    avatars: [],
    houses: [],
    planets: [],
    games: []
  }]
});
assert.strictEqual(remote.profiles[0].selfie, "");
assert.notStrictEqual(remote.profiles[0].portrait, "selfie");

var savedPhoto = store.updateProfile({
  name: store.profile().name,
  bio: store.profile().bio,
  badge: store.profile().badge,
  theme: store.profile().theme,
  portrait: "selfie",
  selfie: jpeg
});
assert.strictEqual(savedPhoto.selfie, jpeg);
assert.strictEqual(savedPhoto.portrait, "selfie");
var cleared = store.updateProfile({
  name: savedPhoto.name,
  bio: savedPhoto.bio,
  badge: savedPhoto.badge,
  theme: savedPhoto.theme,
  portrait: "preset-star",
  selfie: ""
});
assert.strictEqual(cleared.selfie, "");
assert.strictEqual(cleared.portrait, "preset-star");

var selfieSrc = fs.readFileSync(path.join(__dirname, "selfie.js"), "utf8");
assert.ok(selfieSrc.indexOf("facingMode: \"user\"") !== -1);
assert.ok(selfieSrc.indexOf("audio: false") !== -1);
assert.ok(selfieSrc.indexOf("capture") !== -1);
assert.ok(selfieSrc.indexOf("fetch(") === -1);
assert.ok(selfieSrc.indexOf("XMLHttpRequest") === -1);

/* Three.js local vendoring & 3D toybox module checks */
assert.ok(fs.existsSync(path.join(__dirname, "vendor/three.module.min.js")));
assert.ok(fs.existsSync(path.join(__dirname, "vendor/OrbitControls.js")));
var orbitSrc = fs.readFileSync(path.join(__dirname, "vendor/OrbitControls.js"), "utf8");
assert.ok(orbitSrc.indexOf("./three.module.min.js") !== -1);

var threeModules = [
  "three/pbr.js",
  "three/materials.js",
  "three/particles3d.js",
  "three/avatar3d.js",
  "three/furniture3d.js",
  "three/planet3d.js",
  "three/minigames3d.js",
  "three/engine.js"
];
threeModules.forEach(function (rel) {
  var src = fs.readFileSync(path.join(__dirname, rel), "utf8");
  assert.ok(src.indexOf("http://") === -1, rel + " has no http URLs");
  assert.ok(src.indexOf("https://") === -1, rel + " has no https URLs");
  assert.ok(src.indexOf("fetch(") === -1, rel + " makes no network calls");
});

var engineSrc = fs.readFileSync(path.join(__dirname, "three/engine.js"), "utf8");
assert.ok(engineSrc.indexOf("OrbitControls") !== -1);
assert.ok(engineSrc.indexOf("event.preventDefault()") !== -1);
assert.ok(engineSrc.indexOf("snapshotAvatar") !== -1);
assert.ok(engineSrc.indexOf("toggleRenderStyle") !== -1);
assert.ok(engineSrc.indexOf("buildPMREMEnv") !== -1);
assert.ok(engineSrc.indexOf("FilmicComposer") !== -1);
assert.ok(html.indexOf('id="style-mode-toggle"') !== -1);

var pbrSrc = fs.readFileSync(path.join(__dirname, "three/pbr.js"), "utf8");
assert.ok(pbrSrc.indexOf("PMREMGenerator") !== -1);
assert.ok(pbrSrc.indexOf("acesFilm") !== -1);
assert.ok(pbrSrc.indexOf("createRealisticWaterMaterial") !== -1);

assert.ok(phoneSrc.indexOf("speechSynthesis") !== -1);
assert.ok(phoneSrc.indexOf("cancel()") !== -1);
assert.ok(html.indexOf("phone-voice.js") !== -1);
assert.ok(phoneSrc.indexOf("utter.lang") !== -1);
assert.ok(phoneSrc.indexOf("unlockSpeech") !== -1);
assert.ok(phoneSrc.indexOf("en-ZA") !== -1 || fs.readFileSync(path.join(__dirname, "phone-voice.js"), "utf8").indexOf("en-ZA") !== -1);

/* Verify all 7 biomes and 3 mini-game templates exist in catalog */
["candy", "ocean", "crystal", "forest", "desert", "cloud", "galaxy"].forEach(function (b) {
  assert.ok(catalog.byId(catalog.biomes, b), "biome " + b);
});
["star", "sky", "maze"].forEach(function (t) {
  assert.ok(catalog.byId(catalog.templates, t), "template " + t);
});

/* Verify SFX mute toggle works cleanly without AudioContext in Node */
var sfx = require("./sfx.js");
assert.strictEqual(sfx.isMuted(), false);
assert.strictEqual(sfx.toggle(), true);
assert.strictEqual(sfx.isMuted(), true);
assert.strictEqual(sfx.toggle(), false);

/* Verify Pretend Pals are clearly labeled in Phone & Leaderboard */
assert.ok(phoneSrc.indexOf("Pretend call. Not a real phone.") !== -1);
["Gumdrop", "Crystal", "Comet", "Moss"].forEach(function (pal) {
  assert.ok(phoneSrc.indexOf(pal) !== -1, "phone pal " + pal);
  assert.ok(boardSrc.indexOf(pal) !== -1, "board pal " + pal);
});

console.log("avatar universe checks ok");
