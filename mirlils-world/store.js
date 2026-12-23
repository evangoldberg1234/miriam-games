/* Saved people, houses, planets, and mini-games. localStorage key miriam-mirlils-world. */
(function (root) {
  var KEY = "miriam-mirlils-world";
  var listeners = [];
  var switchers = [];
  var memory = null;
  var book = null;

  function catalog() {
    if (root.AUCatalog) return root.AUCatalog;
    if (typeof require === "function") return require("./catalog.js");
    return null;
  }

  function seed() {
    return {
      avatars: [
        {
          id: "seed-luna",
          name: "Luna Star",
          skin: "peach",
          hair: "long",
          hairColor: "violet",
          eyes: "starry",
          outfit: "cape",
          outfitColor: "gold",
          hat: "crown",
          pet: "star"
        },
        {
          id: "seed-pip",
          name: "Pip Pilot",
          skin: "amber",
          hair: "short",
          hairColor: "aqua",
          eyes: "cool",
          outfit: "spacesuit",
          outfitColor: "aqua",
          hat: "antenna",
          pet: "dragon"
        },
        {
          id: "seed-rosie",
          name: "Rosie Moss",
          skin: "rose",
          hair: "puffs",
          hairColor: "pink",
          eyes: "happy",
          outfit: "dress",
          outfitColor: "pink",
          hat: "flower",
          pet: "bunny"
        }
      ],
      houses: [
        {
          id: "seed-cottage",
          name: "Star Cottage",
          style: "cottage",
          wall: "blush",
          trim: "grape",
          items: [
            { kind: "window", c: 0, r: 0 },
            { kind: "shelf", c: 1, r: 0 },
            { kind: "art", c: 3, r: 0 },
            { kind: "bed", c: 0, r: 1 },
            { kind: "table", c: 2, r: 1 },
            { kind: "lamp", c: 3, r: 1 },
            { kind: "rug", c: 1, r: 2 },
            { kind: "plant", c: 3, r: 2 }
          ],
          guests: ["seed-luna"]
        },
        {
          id: "seed-cloud",
          name: "Cloud Club",
          style: "cloud",
          wall: "sky",
          trim: "ocean",
          items: [
            { kind: "window", c: 1, r: 0 },
            { kind: "art", c: 2, r: 0 },
            { kind: "couch", c: 0, r: 1 },
            { kind: "flowers", c: 3, r: 1 },
            { kind: "lamp", c: 0, r: 2 },
            { kind: "petbed", c: 2, r: 2 },
            { kind: "chair", c: 3, r: 2 }
          ],
          guests: ["seed-rosie", "seed-pip"]
        }
      ],
      planets: [
        {
          id: "seed-gumdrop",
          name: "Gumdrop",
          biome: "candy",
          rings: true,
          moons: 2,
          glow: true,
          stars: true,
          houses: [{ id: "seed-cottage", t: 0.28 }],
          people: [
            { id: "seed-luna", t: 0.52 },
            { id: "seed-rosie", t: 0.78 }
          ]
        },
        {
          id: "seed-crystal",
          name: "Crystal Bay",
          biome: "crystal",
          rings: false,
          moons: 1,
          glow: true,
          stars: true,
          houses: [{ id: "seed-cloud", t: 0.66 }],
          people: [{ id: "seed-pip", t: 0.32 }]
        }
      ],
      games: [
        {
          id: "seed-starrun",
          name: "Luna's Star Run",
          avatarId: "seed-luna",
          planetId: "seed-gumdrop",
          template: "star",
          treat: "star",
          hazard: "comet",
          speed: "medium",
          target: 8
        },
        {
          id: "seed-skycandy",
          name: "Sky Candies",
          avatarId: "seed-rosie",
          planetId: "seed-gumdrop",
          template: "sky",
          treat: "candy",
          hazard: "storm",
          speed: "slow",
          target: 8
        },
        {
          id: "seed-maze",
          name: "Moss Maze",
          avatarId: "seed-pip",
          planetId: "seed-crystal",
          template: "maze",
          treat: "gem",
          hazard: "spike",
          speed: "medium",
          target: 5
        }
      ]
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function normalize(raw) {
    var data = raw && typeof raw === "object" ? raw : {};
    return {
      avatars: asArray(data.avatars),
      houses: asArray(data.houses),
      planets: asArray(data.planets),
      games: asArray(data.games)
    };
  }

  function cleanText(value, max, fallback) {
    var text = String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
    if (!text) text = fallback || "";
    if (text.length > max) text = text.slice(0, max);
    return text;
  }

  function normalizeProfile(raw) {
    if (!raw || typeof raw !== "object") return null;
    var bag = normalize(raw);
    var profile = {
      id: raw.id || "profile-miriam",
      name: cleanText(raw.name, 18, "Miriam"),
      bio: cleanText(raw.bio, 48, ""),
      badge: raw.badge || "star",
      theme: raw.theme || "violet",
      portrait: raw.portrait || ((bag.avatars[0] && bag.avatars[0].id) || "preset-star"),
      selfie: selfieUrl(raw.selfie),
      avatars: bag.avatars,
      houses: bag.houses,
      planets: bag.planets,
      games: bag.games,
      worldNumber: pretendDigits(raw.worldNumber),
      scores: normalizeScores(raw.scores, bag)
    };
    if (profile.portrait === "selfie" && !profile.selfie) {
      profile.portrait = (bag.avatars[0] && bag.avatars[0].id) || "preset-star";
    }
    if (raw.lock && raw.lock.on && raw.lock.pinHash) profile.lock = raw.lock;
    return profile;
  }

  function cleanCount(value) {
    var n = Math.floor(Number(value) || 0);
    if (n < 0) n = 0;
    if (n > 99999) n = 99999;
    return n;
  }

  function placedCount(bag) {
    var n = 0;
    var i;
    var houses = (bag && bag.houses) || [];
    var planets = (bag && bag.planets) || [];
    for (i = 0; i < houses.length; i++) n += asArray(houses[i].items).length;
    for (i = 0; i < planets.length; i++) n += asArray(planets[i].houses).length;
    return n;
  }

  function normalizeScores(raw, bag) {
    var src = raw && typeof raw === "object" ? raw : {};
    var hasBuilds = Object.prototype.hasOwnProperty.call(src, "builds");
    return {
      builds: hasBuilds ? cleanCount(src.builds) : placedCount(bag),
      jumps: cleanCount(src.jumps),
      visits: cleanCount(src.visits),
      calls: cleanCount(src.calls)
    };
  }

  function scoreTotal(scores, kind) {
    var src = scores || {};
    var builds = cleanCount(src.builds);
    var jumps = cleanCount(src.jumps);
    var visits = cleanCount(src.visits);
    var calls = cleanCount(src.calls);
    if (kind === "builds") return builds;
    if (kind === "explore") return visits + jumps;
    if (kind === "calls") return calls;
    return builds + jumps + visits + calls;
  }

  function note(kind) {
    if (!memory) return null;
    if (!memory.scores) memory.scores = normalizeScores({}, memory);
    if (kind !== "builds" && kind !== "jumps" && kind !== "visits" && kind !== "calls") return memory.scores;
    memory.scores[kind] = cleanCount(memory.scores[kind]) + 1;
    persist();
    return memory.scores;
  }

  function rankRows(entries) {
    var list = asArray(entries).slice();
    list.sort(function (a, b) {
      var as = Number(a && a.score) || 0;
      var bs = Number(b && b.score) || 0;
      if (bs !== as) return bs - as;
      if (!!a.you !== !!b.you) return a.you ? -1 : 1;
      var an = String((a && a.name) || "").toLowerCase();
      var bn = String((b && b.name) || "").toLowerCase();
      if (an < bn) return -1;
      if (an > bn) return 1;
      return String(a && a.id) < String(b && b.id) ? -1 : 1;
    });
    return list;
  }

  function pretendDigits(value) {
    var digits = String(value == null ? "" : value).replace(/\D/g, "");
    if (digits.length > 4) digits = digits.slice(0, 4);
    if (digits.length < 3) return "";
    return digits;
  }

  function formatWorldNumber(digits) {
    return "WORLD-" + pretendDigits(digits);
  }

  function assignWorldNumbers(profiles) {
    var taken = {};
    var i;
    for (i = 0; i < profiles.length; i++) {
      if (profiles[i].worldNumber && !taken[profiles[i].worldNumber]) taken[profiles[i].worldNumber] = true;
      else profiles[i].worldNumber = "";
    }
    for (i = 0; i < profiles.length; i++) {
      if (profiles[i].worldNumber) continue;
      var n = 101;
      var s = String(profiles[i].id || "");
      var h = 0;
      var c;
      for (c = 0; c < s.length; c++) h = (h + s.charCodeAt(c) * (c + 3)) % 899;
      n = 101 + h;
      var guard = 0;
      while (taken[String(n)] && guard < 900) {
        n = n >= 999 ? 101 : n + 1;
        guard += 1;
      }
      profiles[i].worldNumber = String(n);
      taken[profiles[i].worldNumber] = true;
    }
  }

  function selfieUrl(value) {
    if (root.AUSelfie && root.AUSelfie.isSelfieUrl) return root.AUSelfie.isSelfieUrl(value) ? value : "";
    if (typeof value !== "string") return "";
    if (value.indexOf("data:image/jpeg;base64,") !== 0) return "";
    if (value.length < 31 || value.length >= 180000) return "";
    return value;
  }

  function seedBook() {
    var profile = normalizeProfile(seed());
    profile.id = "profile-miriam";
    profile.name = "Miriam";
    profile.bio = "Makes worlds";
    profile.badge = "star";
    profile.theme = "violet";
    profile.portrait = "seed-luna";
    assignWorldNumbers([profile]);
    return { activeId: profile.id, profiles: [profile] };
  }

  function normalizeBook(raw) {
    var i;
    if (raw && Array.isArray(raw.profiles)) {
      var profiles = [];
      for (i = 0; i < raw.profiles.length; i++) {
        var profile = normalizeProfile(raw.profiles[i]);
        if (profile && profile.id) profiles.push(profile);
      }
      if (!profiles.length) return seedBook();
      assignWorldNumbers(profiles);
      var active = raw.activeId;
      var found = false;
      for (i = 0; i < profiles.length; i++) if (profiles[i].id === active) found = true;
      return { activeId: found ? active : profiles[0].id, profiles: profiles };
    }
    if (raw && (Array.isArray(raw.avatars) || Array.isArray(raw.houses) || Array.isArray(raw.planets) || Array.isArray(raw.games))) {
      var migrated = normalizeProfile({
        id: "profile-miriam",
        name: "Miriam",
        bio: "Makes worlds",
        badge: "star",
        theme: "violet",
        portrait: (raw.avatars && raw.avatars[0] && raw.avatars[0].id) || "preset-star",
        avatars: raw.avatars,
        houses: raw.houses,
        planets: raw.planets,
        games: raw.games
      });
      assignWorldNumbers([migrated]);
      return { activeId: migrated.id, profiles: [migrated] };
    }
    return seedBook();
  }

  function read() {
    try {
      if (typeof localStorage === "undefined") return null;
      return localStorage.getItem(KEY);
    } catch (err) {
      return null;
    }
  }

  function activeProfile() {
    var i;
    for (i = 0; i < book.profiles.length; i++) {
      if (book.profiles[i].id === book.activeId) return book.profiles[i];
    }
    book.activeId = book.profiles[0].id;
    return book.profiles[0];
  }

  function saveBook() {
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(KEY, JSON.stringify(book));
    } catch (err) { /* keep the in-memory copy */ }
  }

  function load() {
    if (book) return memory;
    var raw = read();
    if (!raw) book = seedBook();
    else {
      try {
        book = normalizeBook(JSON.parse(raw));
      } catch (err) {
        book = seedBook();
      }
    }
    memory = activeProfile();
    saveBook();
    return memory;
  }

  function emit() {
    var i;
    for (i = 0; i < listeners.length; i++) listeners[i](memory);
  }

  function tellSwitch() {
    var i;
    for (i = 0; i < switchers.length; i++) switchers[i](memory);
  }

  function persist() {
    saveBook();
    emit();
  }

  function switchProfile(id) {
    var next = find(book.profiles, id);
    if (!next) return null;
    book.activeId = next.id;
    memory = next;
    tellSwitch();
    persist();
    return memory;
  }

  function createProfile(fields) {
    fields = fields || {};
    var profile = normalizeProfile({
      id: uid("profile"),
      name: fields.name || "Friend",
      bio: fields.bio || "",
      badge: fields.badge || "heart",
      theme: fields.theme || "rose",
      portrait: fields.portrait || "preset-star",
      selfie: fields.selfie || "",
      avatars: [],
      houses: [],
      planets: [],
      games: []
    });
    book.profiles.push(profile);
    assignWorldNumbers(book.profiles);
    return switchProfile(profile.id);
  }

  function updateProfile(fields) {
    fields = fields || {};
    memory.name = cleanText(fields.name, 18, memory.name || "Friend");
    memory.bio = cleanText(fields.bio, 48, "");
    if (fields.badge) memory.badge = fields.badge;
    if (fields.theme) memory.theme = fields.theme;
    if (fields.portrait) memory.portrait = fields.portrait;
    if (Object.prototype.hasOwnProperty.call(fields, "selfie")) {
      memory.selfie = selfieUrl(fields.selfie);
    }
    if (memory.portrait === "selfie" && !memory.selfie) {
      memory.portrait = (memory.avatars[0] && memory.avatars[0].id) || "preset-star";
    }
    if (Object.prototype.hasOwnProperty.call(fields, "worldNumber")) {
      var digits = pretendDigits(fields.worldNumber);
      var taken = false;
      var i;
      for (i = 0; i < book.profiles.length; i++) {
        if (book.profiles[i].id !== memory.id && book.profiles[i].worldNumber === digits) taken = true;
      }
      if (digits && !taken) memory.worldNumber = digits;
    }
    persist();
    return memory;
  }

  function removeProfile(id) {
    if (!book || book.profiles.length < 2) return false;
    var wasActive = book.activeId === id;
    book.profiles = dropId(book.profiles, id);
    if (!book.profiles.length) return false;
    if (wasActive) {
      book.activeId = book.profiles[0].id;
      memory = book.profiles[0];
      tellSwitch();
    }
    persist();
    return true;
  }

  function setProfileLock(id, lock) {
    var item = find(book.profiles, id);
    if (!item) return null;
    if (lock) item.lock = clone(lock);
    else delete item.lock;
    persist();
    return item;
  }

  function profileStats(profile) {
    profile = profile || memory;
    return {
      avatars: (profile.avatars || []).length,
      houses: (profile.houses || []).length,
      planets: (profile.planets || []).length,
      games: (profile.games || []).length
    };
  }

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 46656).toString(36);
  }

  function upsert(list, item) {
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === item.id) {
        list[i] = item;
        return item;
      }
    }
    list.push(item);
    return item;
  }

  function dropId(list, id) {
    var next = [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id !== id) next.push(list[i]);
    }
    return next;
  }

  function saveAvatar(avatar) {
    var item = clone(avatar);
    delete item.lock;
    if (!item.id) item.id = uid("ava");
    if (!item.name) item.name = "Pal " + (memory.avatars.length + 1);
    var existing = find(memory.avatars, item.id);
    if (existing && existing.lock) item.lock = clone(existing.lock);
    upsert(memory.avatars, item);
    persist();
    return item;
  }

  function setAvatarLock(id, lock) {
    var item = find(memory.avatars, id);
    if (!item) return null;
    if (lock) item.lock = clone(lock);
    else delete item.lock;
    persist();
    return item;
  }

  function removeAvatar(id) {
    memory.avatars = dropId(memory.avatars, id);
    var i;
    var j;
    for (i = 0; i < memory.houses.length; i++) {
      var guests = [];
      var list = memory.houses[i].guests || [];
      for (j = 0; j < list.length; j++) if (list[j] !== id) guests.push(list[j]);
      memory.houses[i].guests = guests;
    }
    for (i = 0; i < memory.planets.length; i++) {
      var people = memory.planets[i].people || [];
      var kept = [];
      for (j = 0; j < people.length; j++) if (people[j].id !== id) kept.push(people[j]);
      memory.planets[i].people = kept;
    }
    persist();
  }

  function saveHouse(house) {
    var item = clone(house);
    if (!item.id) item.id = uid("house");
    if (!item.name) item.name = "House " + (memory.houses.length + 1);
    item.items = asArray(item.items);
    item.guests = asArray(item.guests);
    upsert(memory.houses, item);
    persist();
    return item;
  }

  function removeHouse(id) {
    memory.houses = dropId(memory.houses, id);
    var i;
    var j;
    for (i = 0; i < memory.planets.length; i++) {
      var houses = memory.planets[i].houses || [];
      var kept = [];
      for (j = 0; j < houses.length; j++) if (houses[j].id !== id) kept.push(houses[j]);
      memory.planets[i].houses = kept;
    }
    persist();
  }

  function savePlanet(planet) {
    var item = clone(planet);
    if (!item.id) item.id = uid("planet");
    if (!item.name) item.name = "Planet " + (memory.planets.length + 1);
    item.houses = asArray(item.houses);
    item.people = asArray(item.people);
    item.moons = Math.max(0, Math.min(3, Number(item.moons) || 0));
    upsert(memory.planets, item);
    persist();
    return item;
  }

  function removePlanet(id) {
    memory.planets = dropId(memory.planets, id);
    persist();
  }

  function saveGame(game) {
    var item = clone(game);
    if (!item.id) item.id = uid("game");
    if (!item.name) item.name = "Game " + (memory.games.length + 1);
    var target = Number(item.target) || 8;
    if (target < 1) target = 1;
    if (target > 30) target = 30;
    item.target = target;
    upsert(memory.games, item);
    persist();
    return item;
  }

  function removeGame(id) {
    memory.games = dropId(memory.games, id);
    persist();
  }

  function find(list, id) {
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  load();

  var api = {
    KEY: KEY,
    seed: seed,
    clone: clone,
    data: function () { return memory; },
    subscribe: function (fn) { listeners.push(fn); },
    onSwitch: function (fn) { switchers.push(fn); },
    normalizeBook: normalizeBook,
    profile: function () { return memory; },
    profiles: function () { return book.profiles.slice(); },
    switchProfile: switchProfile,
    createProfile: createProfile,
    updateProfile: updateProfile,
    removeProfile: removeProfile,
    setProfileLock: setProfileLock,
    stats: profileStats,
    pretendDigits: pretendDigits,
    formatWorldNumber: formatWorldNumber,
    scoreTotal: scoreTotal,
    note: note,
    rankRows: rankRows,
    saveAvatar: saveAvatar,
    setAvatarLock: setAvatarLock,
    removeAvatar: removeAvatar,
    saveHouse: saveHouse,
    removeHouse: removeHouse,
    savePlanet: savePlanet,
    removePlanet: removePlanet,
    saveGame: saveGame,
    removeGame: removeGame,
    avatar: function (id) { return find(memory.avatars, id); },
    house: function (id) { return find(memory.houses, id); },
    planet: function (id) { return find(memory.planets, id); },
    game: function (id) { return find(memory.games, id); },
    knownIds: function () {
      var cat = catalog();
      return cat;
    }
  };

  root.AUStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
