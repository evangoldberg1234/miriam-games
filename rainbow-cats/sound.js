/* Synthesized kid-friendly sound effects for Rainbow Cats 3D.
   Uses Web Audio API only (no external audio assets, zero load latency).
   Safely unlocks on first user gesture for iPad Safari. */
(function (root) {
  "use strict";

  var MUTE_KEY = "miriam-rainbow-cats-muted";
  var ctx = null;
  var muted = false;

  try {
    muted = window.localStorage.getItem(MUTE_KEY) === "1";
  } catch (err) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (err) {
        return null;
      }
    }
    if (ctx && ctx.state === "suspended") {
      try {
        ctx.resume();
      } catch (err) {
        /* ignore */
      }
    }
    return ctx;
  }

  function tone(ac, start, duration, freqStart, freqEnd, type, gainPeak) {
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.12, start + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function playPop() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    tone(ac, t, 0.09, 320, 620, "sine", 0.11);
  }

  function playCat(foundCount) {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var shift = Math.pow(1.06, Math.max(0, (foundCount || 1) - 1));
    /* Bright marimba-like chime */
    tone(ac, t, 0.16, 523.25 * shift, 523.25 * shift, "triangle", 0.13);
    tone(ac, t + 0.08, 0.2, 659.25 * shift, 659.25 * shift, "triangle", 0.14);
    tone(ac, t + 0.16, 0.3, 783.99 * shift, 783.99 * shift, "sine", 0.14);
    /* Cute playful kitten "mew!" glide */
    tone(ac, t + 0.12, 0.11, 740 * shift, 1020 * shift, "sine", 0.07);
    tone(ac, t + 0.23, 0.15, 1020 * shift, 820 * shift, "sine", 0.06);
  }

  function playPurr() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    tone(ac, t, 0.1, 680, 920, "sine", 0.08);
    tone(ac, t + 0.09, 0.13, 920, 780, "sine", 0.07);
  }

  function playRainbow() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    var i;
    for (i = 0; i < notes.length; i++) {
      tone(ac, t + i * 0.06, 0.34, notes[i], notes[i], "sine", 0.09);
      tone(ac, t + i * 0.06, 0.22, notes[i] * 2, notes[i] * 2, "triangle", 0.03);
    }
  }

  function playEmpty() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    /* Soft friendly bubble-bloop */
    tone(ac, t, 0.14, 340, 220, "sine", 0.1);
    tone(ac, t + 0.1, 0.16, 230, 175, "triangle", 0.08);
  }

  function playWin() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var fanfare = [
      { time: 0.0, freq: 523.25, dur: 0.16 },
      { time: 0.12, freq: 659.25, dur: 0.16 },
      { time: 0.24, freq: 783.99, dur: 0.16 },
      { time: 0.36, freq: 1046.5, dur: 0.48 },
      { time: 0.36, freq: 783.99, dur: 0.48 },
      { time: 0.36, freq: 659.25, dur: 0.48 },
      { time: 0.56, freq: 1318.5, dur: 0.36 },
      { time: 0.7, freq: 1567.98, dur: 0.45 }
    ];
    var i;
    for (i = 0; i < fanfare.length; i++) {
      tone(ac, t + fanfare[i].time, fanfare[i].dur, fanfare[i].freq, fanfare[i].freq, "triangle", 0.1);
    }
  }

  function playLose() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var notes = [392.0, 349.23, 329.63, 293.66];
    var i;
    for (i = 0; i < notes.length; i++) {
      tone(ac, t + i * 0.13, 0.24, notes[i], notes[i] * 0.98, "sine", 0.09);
    }
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = !!next;
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch (err) {
      /* ignore */
    }
    if (!muted) playPop();
    return muted;
  }

  function toggleMuted() {
    return setMuted(!muted);
  }

  root.RainbowCatsAudio = {
    unlock: ensureContext,
    playPop: playPop,
    playCat: playCat,
    playPurr: playPurr,
    playRainbow: playRainbow,
    playEmpty: playEmpty,
    playWin: playWin,
    playLose: playLose,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMuted: toggleMuted
  };
})(typeof window !== "undefined" ? window : global);
