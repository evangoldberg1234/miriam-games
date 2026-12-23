/* Kid-friendly Web Audio chimes & SFX. Zero autoplay: starts only after user interaction. */
(function (root) {
  var MUTE_KEY = "miriam-world-sfx-muted";
  var ctx = null;
  var muted = false;

  try {
    if (typeof localStorage !== "undefined") {
      muted = localStorage.getItem(MUTE_KEY) === "1";
    }
  } catch (err) {
    muted = false;
  }

  function ensureCtx() {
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
    if (ctx && ctx.state === "suspended" && ctx.resume) {
      try { ctx.resume(); } catch (err2) { /* ignore */ }
    }
    return ctx;
  }

  function tone(freq, startOffset, duration, type, volume, endFreq) {
    var c = ensureCtx();
    if (!c) return;
    var now = c.currentTime + (startOffset || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.08, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function play(kind) {
    if (muted) return;
    if (kind === "tap") {
      tone(540, 0, 0.07, "sine", 0.06, 680);
    } else if (kind === "pop") {
      tone(420, 0, 0.09, "triangle", 0.08, 760);
    } else if (kind === "place") {
      tone(523.25, 0, 0.11, "triangle", 0.08);
      tone(659.25, 0.06, 0.13, "triangle", 0.08);
      tone(783.99, 0.12, 0.16, "sine", 0.07);
    } else if (kind === "erase") {
      tone(440, 0, 0.11, "sine", 0.06, 260);
    } else if (kind === "save") {
      tone(523.25, 0, 0.1, "sine", 0.07);
      tone(659.25, 0.07, 0.1, "sine", 0.07);
      tone(783.99, 0.14, 0.12, "sine", 0.08);
      tone(1046.5, 0.22, 0.24, "triangle", 0.09);
    } else if (kind === "jump") {
      tone(290, 0, 0.15, "sine", 0.08, 620);
    } else if (kind === "collect") {
      tone(740, 0, 0.09, "sine", 0.09, 988);
      tone(1174.66, 0.06, 0.14, "triangle", 0.08);
    } else if (kind === "bump") {
      tone(210, 0, 0.16, "triangle", 0.09, 115);
    } else if (kind === "win") {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      var i;
      for (i = 0; i < notes.length; i++) {
        tone(notes[i], i * 0.085, 0.24, "triangle", 0.09);
      }
    } else if (kind === "emote") {
      tone(620, 0, 0.09, "sine", 0.07, 860);
      tone(860, 0.08, 0.14, "sine", 0.07, 1020);
    }
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = !!next;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      }
    } catch (err) { /* ignore */ }
    return muted;
  }

  function toggle() {
    var next = setMuted(!muted);
    if (!next) play("tap");
    return next;
  }

  var api = {
    play: play,
    isMuted: isMuted,
    setMuted: setMuted,
    toggle: toggle
  };

  root.AUSfx = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
