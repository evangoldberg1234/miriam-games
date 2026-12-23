/* World Phone voice picker. English accents only; never fall back to Russian. */
(function (root) {
  var PAL_TUNES = {
    "pal-gumdrop": { accent: "en-US", pitch: 1.36, rate: 1.06, slot: 0 },
    "pal-crystal": { accent: "en-US", pitch: 1.18, rate: 0.94, slot: 1 },
    "pal-comet": { accent: "en-US", pitch: 1.05, rate: 1.16, slot: 2 },
    "pal-moss": { accent: "en-ZA", pitch: 1.02, rate: 0.97, slot: 0 }
  };

  function normLang(lang) {
    return String(lang || "").replace(/_/g, "-").toLowerCase();
  }

  function isRussian(voice) {
    if (!voice) return false;
    var lang = normLang(voice.lang);
    var name = String(voice.name || "").toLowerCase();
    if (lang === "ru" || lang.indexOf("ru-") === 0) return true;
    if (name.indexOf("russian") !== -1) return true;
    if (name.indexOf("milena") !== -1 || name.indexOf("yuri") !== -1) return true;
    return false;
  }

  function langIs(voice, prefix) {
    var lang = normLang(voice && voice.lang);
    var want = normLang(prefix);
    return lang === want || lang.indexOf(want + "-") === 0;
  }

  function naturalBonus(voice) {
    var name = String((voice && voice.name) || "").toLowerCase();
    if (/natural|enhanced|premium|neural|samantha|siri|google/.test(name)) return 0;
    return 3;
  }

  function localBonus(voice) {
    return voice && voice.localService ? 0 : 1;
  }

  function scoreVoice(voice, accent) {
    if (!voice || isRussian(voice)) return 1000;
    var want = accent === "en-ZA" ? "en-ZA" : "en-US";
    var quality = naturalBonus(voice) + localBonus(voice);
    if (want === "en-ZA") {
      if (langIs(voice, "en-ZA")) return 0 + quality;
      if (langIs(voice, "af-ZA") || langIs(voice, "af")) return 20 + quality;
      if (langIs(voice, "en-GB")) return 40 + quality;
      if (langIs(voice, "en-US")) return 50 + quality;
      if (langIs(voice, "en")) return 60 + quality;
      return 1000;
    }
    if (langIs(voice, "en-US")) return 0 + quality;
    if (langIs(voice, "en-CA")) return 20 + quality;
    if (langIs(voice, "en-GB")) return 30 + quality;
    if (langIs(voice, "en-AU")) return 34 + quality;
    if (langIs(voice, "en")) return 40 + quality;
    return 1000;
  }

  function pickVoice(voices, accent, slot) {
    var list = voices || [];
    var want = accent === "en-ZA" ? "en-ZA" : "en-US";
    var best = 1000;
    var band = [];
    var i;
    for (i = 0; i < list.length; i++) {
      var rank = scoreVoice(list[i], want);
      if (rank < best) {
        best = rank;
        band = [list[i]];
      } else if (rank === best && rank < 1000) {
        band.push(list[i]);
      }
    }
    if (!band.length) return null;
    var index = Math.abs(slot | 0) % band.length;
    return band[index];
  }

  function utterLang(voice, accent) {
    var want = accent === "en-ZA" ? "en-ZA" : "en-US";
    if (voice && !isRussian(voice) && voice.lang) {
      var lang = String(voice.lang).replace(/_/g, "-");
      if (/^en(-|$)/i.test(lang) || /^af(-|$)/i.test(lang)) return lang;
    }
    return want;
  }

  function hashName(text) {
    var hash = 0;
    var s = String(text || "Friend");
    var i;
    for (i = 0; i < s.length; i++) hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
    return Math.abs(hash);
  }

  function accentFor(id) {
    var pal = PAL_TUNES[id];
    if (pal) return pal.accent;
    return "en-US";
  }

  function tuneFor(id, name) {
    var pal = PAL_TUNES[id];
    if (pal) {
      return { accent: pal.accent, pitch: pal.pitch, rate: pal.rate, slot: pal.slot };
    }
    var hash = hashName(String(id || "") + ":" + String(name || "Friend"));
    return {
      accent: "en-US",
      pitch: 0.96 + (hash % 36) / 100,
      rate: 0.94 + ((hash >> 4) % 18) / 100,
      slot: hash % 5
    };
  }

  var api = {
    pickVoice: pickVoice,
    utterLang: utterLang,
    accentFor: accentFor,
    tuneFor: tuneFor,
    isRussian: isRussian,
    normLang: normLang
  };

  root.AUPhoneVoice = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
