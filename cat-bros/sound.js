/* Web Audio synthesizer for Super Cat Bros.
   Zero external audio files; cheerful cat-friendly sound effects with mute toggle. */
(function (root) {
  "use strict";

  var MUTE_KEY = "miriam-cat-bros-muted";
  var ctx = null;
  var muted = false;

  try {
    muted = root.localStorage && root.localStorage.getItem(MUTE_KEY) === "1";
  } catch (err) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
      } catch (err) {
        return null;
      }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try {
        ctx.resume();
      } catch (err) {
        /* Safari resumes on the next user gesture. */
      }
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var ac = ensureContext();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var t1 = t0 + dur;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t1);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol == null ? 0.14 : vol, t0 + Math.min(0.012, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  }

  function notes(list, type, vol) {
    var t = 0;
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.f > 0) {
        tone(n.f, n.end || n.f, n.d, n.t || type || "triangle", n.v == null ? (vol || 0.12) : n.v, t);
      }
      t += n.gap != null ? n.gap : n.d;
    }
  }

  function isMuted() {
    return !!muted;
  }

  function setMuted(next) {
    muted = !!next;
    try {
      if (root.localStorage) {
        root.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      }
    } catch (err) {
      /* Storage may be blocked in private mode. */
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function unlock() {
    ensureContext();
  }

  function jump(isBig) {
    if (isBig) {
      tone(240, 620, 0.16, "square", 0.06, 0);
      tone(320, 740, 0.12, "triangle", 0.08, 0.02);
    } else {
      tone(310, 720, 0.15, "square", 0.055, 0);
    }
  }

  function bounce() {
    tone(220, 880, 0.24, "sine", 0.15, 0);
    tone(440, 1080, 0.2, "triangle", 0.09, 0.04);
  }

  function treat() {
    tone(988, 988, 0.06, "square", 0.055, 0);
    tone(1319, 1319, 0.18, "triangle", 0.1, 0.055);
  }

  function bump() {
    tone(160, 85, 0.09, "triangle", 0.14, 0);
  }

  function breakBlock() {
    tone(280, 95, 0.08, "sawtooth", 0.08, 0);
    tone(190, 70, 0.1, "square", 0.06, 0.04);
    tone(360, 120, 0.07, "triangle", 0.07, 0.06);
  }

  function powerupAppear() {
    notes([
      { f: 392, d: 0.06 }, { f: 494, d: 0.06 }, { f: 587, d: 0.06 },
      { f: 659, d: 0.06 }, { f: 784, d: 0.12 }
    ], "triangle", 0.09);
  }

  function powerup() {
    notes([
      { f: 523, d: 0.07 }, { f: 659, d: 0.07 }, { f: 784, d: 0.07 },
      { f: 1047, d: 0.1 }, { f: 784, d: 0.06 }, { f: 1047, d: 0.18 }
    ], "triangle", 0.11);
  }

  function oneUp() {
    notes([
      { f: 659, d: 0.07 }, { f: 784, d: 0.07 }, { f: 1319, d: 0.07 },
      { f: 1047, d: 0.07 }, { f: 1175, d: 0.07 }, { f: 1568, d: 0.18 }
    ], "triangle", 0.12);
  }

  function stomp() {
    tone(280, 620, 0.08, "triangle", 0.14, 0);
    tone(420, 190, 0.09, "sine", 0.1, 0.04);
  }

  function kick() {
    tone(180, 460, 0.09, "square", 0.065, 0);
  }

  function yarn() {
    tone(660, 320, 0.08, "triangle", 0.08, 0);
    tone(880, 520, 0.06, "sine", 0.05, 0.02);
  }

  function pipe() {
    notes([
      { f: 520, end: 360, d: 0.08 },
      { f: 420, end: 260, d: 0.08 },
      { f: 320, end: 180, d: 0.12 }
    ], "square", 0.05);
  }

  function checkpoint() {
    notes([
      { f: 587, d: 0.08 }, { f: 880, d: 0.08 }, { f: 1175, d: 0.22 }
    ], "triangle", 0.11);
  }

  function catRescue() {
    tone(620, 940, 0.11, "sine", 0.11, 0);
    tone(880, 740, 0.09, "sine", 0.09, 0.11);
    tone(1047, 1319, 0.18, "triangle", 0.11, 0.21);
  }

  function hurt() {
    notes([
      { f: 520, end: 360, d: 0.1 },
      { f: 360, end: 210, d: 0.16 }
    ], "triangle", 0.12);
  }

  function bossHit() {
    tone(190, 90, 0.16, "sawtooth", 0.09, 0);
    tone(330, 150, 0.12, "triangle", 0.09, 0.03);
  }

  function bridgeDrop() {
    notes([
      { f: 220, end: 120, d: 0.12, t: "sawtooth", v: 0.07 },
      { f: 180, end: 95, d: 0.14, t: "sawtooth", v: 0.07 },
      { f: 140, end: 70, d: 0.22, t: "sawtooth", v: 0.07 }
    ]);
  }

  function flagpole() {
    notes([
      { f: 392, d: 0.08 }, { f: 523, d: 0.08 }, { f: 659, d: 0.08 },
      { f: 784, d: 0.08 }, { f: 1047, d: 0.12 }, { f: 784, d: 0.08 },
      { f: 1047, d: 0.08 }, { f: 1319, d: 0.34 }
    ], "triangle", 0.11);
  }

  function bossDefeat() {
    notes([
      { f: 523, d: 0.09 }, { f: 659, d: 0.09 }, { f: 784, d: 0.09 },
      { f: 1047, d: 0.12 }, { f: 988, d: 0.09 }, { f: 1047, d: 0.12 },
      { f: 1319, d: 0.14 }, { f: 1568, d: 0.42 }
    ], "triangle", 0.12);
  }

  function levelFail() {
    notes([
      { f: 494, d: 0.12 }, { f: 440, d: 0.12 },
      { f: 392, d: 0.14 }, { f: 330, d: 0.26 }
    ], "triangle", 0.11);
  }

  function starBeat() {
    tone(1047, 1568, 0.06, "sine", 0.04, 0);
  }

  root.CatBrosAudio = {
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute,
    unlock: unlock,
    jump: jump,
    bounce: bounce,
    treat: treat,
    bump: bump,
    breakBlock: breakBlock,
    powerupAppear: powerupAppear,
    powerup: powerup,
    oneUp: oneUp,
    stomp: stomp,
    kick: kick,
    yarn: yarn,
    pipe: pipe,
    checkpoint: checkpoint,
    catRescue: catRescue,
    hurt: hurt,
    bossHit: bossHit,
    bridgeDrop: bridgeDrop,
    flagpole: flagpole,
    bossDefeat: bossDefeat,
    levelFail: levelFail,
    starBeat: starBeat
  };
})(typeof window !== "undefined" ? window : globalThis);
