/* Synthesized kid-friendly sound effects for Miriam's Rainbow Hangman.
   Uses Web Audio API only (zero external audio assets).
   Safely unlocks on first tap or keypress for iPad Safari. */
(function (root) {
  "use strict";

  var MUTE_KEY = "miriam-hangman-muted";
  var ctx = null;
  var muted = false;

  try {
    muted = root.localStorage && root.localStorage.getItem(MUTE_KEY) === "1";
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
    gain.gain.linearRampToValueAtTime(gainPeak || 0.11, start + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function playTap() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    tone(ac, t, 0.07, 420, 620, "sine", 0.08);
  }

  function playHit(combo) {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var shift = Math.pow(1.055, Math.min(8, Math.max(0, (combo || 1) - 1)));
    tone(ac, t, 0.14, 523.25 * shift, 523.25 * shift, "triangle", 0.12);
    tone(ac, t + 0.07, 0.22, 659.25 * shift, 783.99 * shift, "sine", 0.11);
  }

  function playMiss() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    /* Playful balloon pop! Quick bright snap followed by a gentle downward puff */
    tone(ac, t, 0.06, 520, 140, "triangle", 0.14);
    tone(ac, t + 0.04, 0.14, 300, 170, "sine", 0.08);
  }

  function playHint() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var notes = [659.25, 783.99, 1046.5];
    var i;
    for (i = 0; i < notes.length; i++) {
      tone(ac, t + i * 0.065, 0.22, notes[i], notes[i], "sine", 0.08);
    }
  }

  function playWin() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    var notes = [
      { time: 0.0, freq: 523.25, dur: 0.15 },
      { time: 0.11, freq: 659.25, dur: 0.15 },
      { time: 0.22, freq: 783.99, dur: 0.15 },
      { time: 0.33, freq: 1046.5, dur: 0.42 },
      { time: 0.33, freq: 783.99, dur: 0.42 },
      { time: 0.52, freq: 1174.66, dur: 0.22 },
      { time: 0.68, freq: 1318.5, dur: 0.45 }
    ];
    var i;
    for (i = 0; i < notes.length; i++) {
      tone(ac, t + notes[i].time, notes[i].dur, notes[i].freq, notes[i].freq, "triangle", 0.095);
    }
  }

  function playLose() {
    var ac = ensureContext();
    if (!ac) return;
    var t = ac.currentTime;
    /* Sweet, gentle parachute glide chime */
    var notes = [523.25, 440.0, 392.0, 349.23];
    var i;
    for (i = 0; i < notes.length; i++) {
      tone(ac, t + i * 0.14, 0.28, notes[i], notes[i] * 0.985, "sine", 0.085);
    }
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = !!next;
    try {
      if (root.localStorage) root.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch (err) {
      /* ignore */
    }
    if (!muted) playTap();
    return muted;
  }

  function toggleMuted() {
    return setMuted(!muted);
  }

  root.HangmanAudio = {
    unlock: ensureContext,
    playTap: playTap,
    playHit: playHit,
    playMiss: playMiss,
    playHint: playHint,
    playWin: playWin,
    playLose: playLose,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMuted: toggleMuted
  };
})(typeof window !== "undefined" ? window : global);
