/* Sliding Custom Color Palette Studio: presets, 2D touch SL canvas, Hue slider, and saved custom colors. */
(function (root) {
  var CUSTOM_KEY = "miriam-au-custom-colors";
  var MAX_SAVED = 24;
  var memoryCustom = null;

  function clamp(n, min, max) {
    return n < min ? min : (n > max ? max : n);
  }

  function isValidHex(value) {
    return typeof value === "string" && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
  }

  function normalizeHex(value) {
    if (!isValidHex(value)) return "";
    var s = value.trim().toLowerCase();
    if (s.length === 4) {
      return "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    }
    return s;
  }

  function hexToRgb(hex) {
    var norm = normalizeHex(hex);
    if (!norm) return null;
    return {
      r: parseInt(norm.slice(1, 3), 16),
      g: parseInt(norm.slice(3, 5), 16),
      b: parseInt(norm.slice(5, 7), 16)
    };
  }

  function rgbToHex(r, g, b) {
    function byte(v) {
      var x = clamp(Math.round(v), 0, 255).toString(16);
      return x.length < 2 ? "0" + x : x;
    }
    return "#" + byte(r) + byte(g) + byte(b);
  }

  function hslToHex(h, s, l) {
    var hue = ((Number(h) || 0) % 360 + 360) % 360;
    var sat = clamp(Number(s) || 0, 0, 100) / 100;
    var lig = clamp(Number(l) || 0, 0, 100) / 100;
    var c = (1 - Math.abs(2 * lig - 1)) * sat;
    var x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    var m = lig - c / 2;
    var rp = 0, gp = 0, bp = 0;
    if (hue < 60) { rp = c; gp = x; }
    else if (hue < 120) { rp = x; gp = c; }
    else if (hue < 180) { gp = c; bp = x; }
    else if (hue < 240) { gp = x; bp = c; }
    else if (hue < 300) { rp = x; bp = c; }
    else { rp = c; bp = x; }
    return rgbToHex((rp + m) * 255, (gp + m) * 255, (bp + m) * 255);
  }

  function hexToHsl(hex) {
    var rgb = hexToRgb(hex) || { r: 255, g: 93, b: 143 };
    var r = rgb.r / 255;
    var g = rgb.g / 255;
    var b = rgb.b / 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    var l = (max + min) / 2;
    var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d !== 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    return {
      h: Math.round(h) % 360,
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  /* Accepts either a catalog preset id (e.g. "violet") or a direct hex color ("#ff44aa"). */
  function resolveColor(list, value, fallback) {
    var fb = normalizeHex(fallback) || "#ff5d8f";
    if (isValidHex(value)) return normalizeHex(value);
    if (Array.isArray(list) && value) {
      var i;
      for (i = 0; i < list.length; i++) {
        if (list[i] && list[i].id === value && list[i].color) {
          return normalizeHex(list[i].color) || fb;
        }
      }
    }
    return fb;
  }

  function storageOf(customStorage) {
    if (customStorage) return customStorage;
    try {
      if (typeof localStorage !== "undefined") return localStorage;
    } catch (err) { /* ignore */ }
    return null;
  }

  function defaultSaved() {
    return [
      { hex: "#ff6ec7", label: "Bubblegum" },
      { hex: "#7cf3d4", label: "Seafoam" },
      { hex: "#c084ff", label: "Lavender" },
      { hex: "#ff9e5e", label: "Mango" }
    ];
  }

  function normalizeSavedList(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    var seen = {};
    var i;
    for (i = 0; i < raw.length && out.length < MAX_SAVED; i++) {
      var item = raw[i];
      var hex = typeof item === "string" ? normalizeHex(item) : normalizeHex(item && item.hex);
      if (!hex || seen[hex]) continue;
      seen[hex] = true;
      var label = (item && typeof item === "object" && item.label)
        ? String(item.label).trim().slice(0, 18)
        : hex.toUpperCase();
      out.push({ hex: hex, label: label || hex.toUpperCase() });
    }
    return out;
  }

  function loadCustomColors(customStorage) {
    var st = storageOf(customStorage);
    if (!st) {
      if (!memoryCustom) memoryCustom = defaultSaved();
      return memoryCustom.slice();
    }
    try {
      var raw = st.getItem(CUSTOM_KEY);
      if (!raw) {
        var seeded = defaultSaved();
        st.setItem(CUSTOM_KEY, JSON.stringify(seeded));
        return seeded;
      }
      var parsed = JSON.parse(raw);
      return normalizeSavedList(parsed);
    } catch (err) {
      return defaultSaved();
    }
  }

  function writeCustomColors(list, customStorage) {
    var clean = normalizeSavedList(list);
    var st = storageOf(customStorage);
    if (!st) {
      memoryCustom = clean.slice();
      return clean;
    }
    try {
      st.setItem(CUSTOM_KEY, JSON.stringify(clean));
    } catch (err) {
      memoryCustom = clean.slice();
    }
    return clean;
  }

  function saveCustomColor(hex, label, customStorage) {
    var norm = normalizeHex(hex);
    if (!norm) return loadCustomColors(customStorage);
    var list = loadCustomColors(customStorage).filter(function (c) { return c.hex !== norm; });
    var cleanLabel = label ? String(label).trim().slice(0, 18) : norm.toUpperCase();
    list.unshift({ hex: norm, label: cleanLabel || norm.toUpperCase() });
    if (list.length > MAX_SAVED) list.length = MAX_SAVED;
    return writeCustomColors(list, customStorage);
  }

  function removeCustomColor(hex, customStorage) {
    var norm = normalizeHex(hex);
    var list = loadCustomColors(customStorage).filter(function (c) { return c.hex !== norm; });
    return writeCustomColors(list, customStorage);
  }

  function resetMemory() {
    memoryCustom = null;
  }

  /* ---- Touch-friendly Sliding Color Palette Studio UI Component ---- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function drawSLCanvas(canvas, hue) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext("2d");
    var x;
    var gradX = ctx.createLinearGradient(0, 0, w, 0);
    gradX.addColorStop(0, "hsl(" + hue + ", 0%, 50%)");
    gradX.addColorStop(1, "hsl(" + hue + ", 100%, 50%)");
    ctx.fillStyle = gradX;
    ctx.fillRect(0, 0, w, h);

    // Overlay top white & bottom black so vertical axis spans lightness 100% -> 0% cleanly
    var gradY = ctx.createLinearGradient(0, 0, 0, h);
    gradY.addColorStop(0, "rgba(255,255,255,1)");
    gradY.addColorStop(0.5, "rgba(255,255,255,0)");
    gradY.addColorStop(0.5, "rgba(0,0,0,0)");
    gradY.addColorStop(1, "rgba(0,0,0,1)");
    ctx.fillStyle = gradY;
    ctx.fillRect(0, 0, w, h);
    void x;
  }

  function drawHueCanvas(canvas) {
    if (!canvas || !canvas.getContext) return;
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext("2d");
    var grad = ctx.createLinearGradient(0, 0, w, 0);
    var stops = [0, 60, 120, 180, 240, 300, 360];
    var i;
    for (i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i] / 360, "hsl(" + stops[i] + ", 96%, 52%)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  var openCustomByRole = {};

  function mountPicker(container, opts) {
    if (!container || typeof document === "undefined") return null;
    opts = opts || {};
    var presets = Array.isArray(opts.presets) ? opts.presets : [];
    var roleKey = opts.role || "default";
    var initialValue = opts.value || (presets[0] && presets[0].id) || "#ff5d8f";
    var activeHex = resolveColor(presets, initialValue, opts.fallback || "#ff5d8f");
    var hsl = hexToHsl(activeHex);
    var onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
    var showCustom = Object.prototype.hasOwnProperty.call(openCustomByRole, roleKey)
      ? openCustomByRole[roleKey]
      : !!opts.defaultCustomOpen;

    while (container.firstChild) container.removeChild(container.firstChild);

    var wrap = el("div", "au-pal");
    wrap.setAttribute("data-pal-role", roleKey);

    // Top row: label + active chip + basic presets + Custom slider toggle + Save Color
    var topRow = el("div", "au-pal-top");
    var info = el("div", "au-pal-current");
    var preview = el("span", "au-pal-preview");
    preview.style.background = activeHex;
    var titleSpan = el("span", "au-pal-title", opts.label || "Color");
    var hexBadge = el("span", "au-pal-hex", activeHex.toUpperCase());
    info.appendChild(preview);
    info.appendChild(titleSpan);
    info.appendChild(hexBadge);

    var controls = el("div", "au-pal-top-btns");
    var customBtn = el("button", "au-pal-chip au-pal-custom-btn" + (showCustom ? " is-on" : ""), showCustom ? "🎨 Hide Slider" : "🌈 Custom Slider");
    customBtn.type = "button";
    customBtn.setAttribute("aria-expanded", showCustom ? "true" : "false");

    var saveBtn = el("button", "au-pal-chip au-pal-save-btn", "+ Save Color");
    saveBtn.type = "button";
    saveBtn.setAttribute("aria-label", "Save current custom color");

    controls.appendChild(customBtn);
    controls.appendChild(saveBtn);
    topRow.appendChild(info);
    topRow.appendChild(controls);
    wrap.appendChild(topRow);

    // Basic preset swatches row
    var presetRow = el("div", "au-pal-swatches");
    presetRow.setAttribute("role", "group");
    presetRow.setAttribute("aria-label", (opts.label || "Color") + " basic presets");
    var presetButtons = [];
    var i;
    for (i = 0; i < presets.length; i++) {
      (function (item) {
        var b = el("button", "au-pal-dot");
        b.type = "button";
        b.title = item.label;
        b.setAttribute("aria-label", item.label);
        b.style.background = item.color;
        var normP = normalizeHex(item.color);
        var isOn = initialValue === item.id || activeHex === normP;
        if (isOn) b.classList.add("is-on");
        b.setAttribute("aria-pressed", isOn ? "true" : "false");
        b.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("pop");
          activeHex = normP;
          hsl = hexToHsl(activeHex);
          syncUI(item.id);
          onChange(item.id, activeHex);
        });
        presetButtons.push({ btn: b, item: item, hex: normP });
        presetRow.appendChild(b);
      })(presets[i]);
    }
    wrap.appendChild(presetRow);

    // Sliding Custom Color Panel (2D touch SL canvas + smooth Hue slider + Saved custom palette)
    var slideBox = el("div", "au-pal-slider-panel");
    slideBox.hidden = !showCustom;

    var slWrap = el("div", "au-pal-sl-wrap");
    var slCanvas = document.createElement("canvas");
    slCanvas.className = "au-pal-sl-canvas";
    slCanvas.width = 280;
    slCanvas.height = 104;
    slCanvas.setAttribute("role", "slider");
    slCanvas.setAttribute("aria-label", "Slide finger to pick saturation and brightness");
    slCanvas.setAttribute("tabindex", "0");
    var slThumb = el("span", "au-pal-sl-thumb");
    slWrap.appendChild(slCanvas);
    slWrap.appendChild(slThumb);

    var hueWrap = el("div", "au-pal-hue-wrap");
    var hueCanvas = document.createElement("canvas");
    hueCanvas.className = "au-pal-hue-canvas";
    hueCanvas.width = 280;
    hueCanvas.height = 28;
    hueCanvas.setAttribute("role", "slider");
    hueCanvas.setAttribute("aria-label", "Slide finger to pick color hue");
    hueCanvas.setAttribute("aria-valuemin", "0");
    hueCanvas.setAttribute("aria-valuemax", "360");
    hueCanvas.setAttribute("tabindex", "0");
    var hueThumb = el("span", "au-pal-hue-thumb");
    hueWrap.appendChild(hueCanvas);
    hueWrap.appendChild(hueThumb);

    var slideHint = el("p", "au-pal-hint", "Slide your finger across the rainbow bar & palette to mix any color!");
    slideBox.appendChild(slWrap);
    slideBox.appendChild(hueWrap);
    slideBox.appendChild(slideHint);
    wrap.appendChild(slideBox);

    // Saved custom colors strip (always visible if Miriam has saved colors!)
    var savedWrap = el("div", "au-pal-saved-row");
    var savedLbl = el("span", "au-pal-saved-lbl", "Saved:");
    var savedListEl = el("div", "au-pal-saved-list");
    savedWrap.appendChild(savedLbl);
    savedWrap.appendChild(savedListEl);
    wrap.appendChild(savedWrap);

    function renderSaved() {
      while (savedListEl.firstChild) savedListEl.removeChild(savedListEl.firstChild);
      var saved = loadCustomColors();
      savedWrap.hidden = saved.length === 0 && !showCustom;
      if (!saved.length) {
        savedListEl.appendChild(el("span", "au-pal-empty", "Tap + Save Color to keep a favorite!"));
        return;
      }
      var k;
      for (k = 0; k < saved.length; k++) {
        (function (entry) {
          var pill = el("span", "au-pal-saved-chip" + (entry.hex === activeHex ? " is-on" : ""));
          var pick = el("button", "au-pal-saved-dot");
          pick.type = "button";
          pick.style.background = entry.hex;
          pick.setAttribute("aria-label", "Use saved color " + entry.label);
          pick.title = entry.label;
          pick.addEventListener("click", function () {
            if (window.AUSfx) window.AUSfx.play("pop");
            activeHex = entry.hex;
            hsl = hexToHsl(activeHex);
            syncUI(entry.hex);
            onChange(entry.hex, activeHex);
          });
          var del = el("button", "au-pal-saved-del", "×");
          del.type = "button";
          del.setAttribute("aria-label", "Remove saved color " + entry.label);
          del.addEventListener("click", function (ev) {
            ev.stopPropagation();
            if (window.AUSfx) window.AUSfx.play("erase");
            removeCustomColor(entry.hex);
            renderSaved();
          });
          pill.appendChild(pick);
          pill.appendChild(del);
          savedListEl.appendChild(pill);
        })(saved[k]);
      }
    }

    function positionThumbs() {
      drawSLCanvas(slCanvas, hsl.h);
      drawHueCanvas(hueCanvas);
      slThumb.style.left = clamp(hsl.s, 0, 100) + "%";
      slThumb.style.top = clamp(100 - hsl.l, 0, 100) + "%";
      slThumb.style.background = activeHex;
      hueThumb.style.left = (clamp(hsl.h, 0, 360) / 360) * 100 + "%";
      hueThumb.style.background = "hsl(" + hsl.h + ", 96%, 52%)";
      hueCanvas.setAttribute("aria-valuenow", String(Math.round(hsl.h)));
    }

    function syncUI(selectedToken) {
      preview.style.background = activeHex;
      hexBadge.textContent = activeHex.toUpperCase();
      var idx;
      for (idx = 0; idx < presetButtons.length; idx++) {
        var pb = presetButtons[idx];
        var hit = (selectedToken && pb.item.id === selectedToken) || pb.hex === activeHex;
        pb.btn.classList.toggle("is-on", hit);
        pb.btn.setAttribute("aria-pressed", hit ? "true" : "false");
      }
      positionThumbs();
      renderSaved();
    }

    // Pointer drag wiring (works seamlessly on iPad Safari touch, Fold 8 touch, and mouse!)
    function bindSlider(elTarget, onPoint) {
      var dragging = false;
      var activePointerId = null;
      function emit(ev) {
        var rect = elTarget.getBoundingClientRect();
        var nx = clamp((ev.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
        var ny = clamp((ev.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
        onPoint(nx, ny);
      }
      elTarget.addEventListener("pointerdown", function (ev) {
        if (ev.button && ev.button !== 0) return;
        ev.preventDefault();
        dragging = true;
        activePointerId = ev.pointerId;
        if (elTarget.setPointerCapture) {
          try { elTarget.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        }
        emit(ev);
      });
      elTarget.addEventListener("pointermove", function (ev) {
        if (!dragging || ev.pointerId !== activePointerId) return;
        ev.preventDefault();
        emit(ev);
      });
      function end(ev) {
        if (!dragging || (ev.pointerId != null && ev.pointerId !== activePointerId)) return;
        dragging = false;
        activePointerId = null;
      }
      elTarget.addEventListener("pointerup", end);
      elTarget.addEventListener("pointercancel", end);
    }

    bindSlider(slWrap, function (nx, ny) {
      hsl.s = Math.round(nx * 100);
      hsl.l = Math.round((1 - ny) * 100);
      activeHex = hslToHex(hsl.h, hsl.s, hsl.l);
      syncUI(activeHex);
      onChange(activeHex, activeHex);
    });

    bindSlider(hueWrap, function (nx) {
      hsl.h = Math.round(nx * 360) % 360;
      if (hsl.s < 20) hsl.s = 82;
      if (hsl.l < 15 || hsl.l > 88) hsl.l = 55;
      activeHex = hslToHex(hsl.h, hsl.s, hsl.l);
      syncUI(activeHex);
      onChange(activeHex, activeHex);
    });

    // Keyboard arrow support for accessibility
    hueCanvas.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
        ev.preventDefault();
        hsl.h = (hsl.h - 8 + 360) % 360;
      } else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
        ev.preventDefault();
        hsl.h = (hsl.h + 8) % 360;
      } else return;
      activeHex = hslToHex(hsl.h, Math.max(hsl.s, 75), clamp(hsl.l, 25, 78));
      syncUI(activeHex);
      onChange(activeHex, activeHex);
    });

    slCanvas.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft") { ev.preventDefault(); hsl.s = clamp(hsl.s - 6, 0, 100); }
      else if (ev.key === "ArrowRight") { ev.preventDefault(); hsl.s = clamp(hsl.s + 6, 0, 100); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); hsl.l = clamp(hsl.l + 6, 0, 100); }
      else if (ev.key === "ArrowDown") { ev.preventDefault(); hsl.l = clamp(hsl.l - 6, 0, 100); }
      else return;
      activeHex = hslToHex(hsl.h, hsl.s, hsl.l);
      syncUI(activeHex);
      onChange(activeHex, activeHex);
    });

    customBtn.addEventListener("click", function () {
      showCustom = !showCustom;
      openCustomByRole[roleKey] = showCustom;
      slideBox.hidden = !showCustom;
      customBtn.classList.toggle("is-on", showCustom);
      customBtn.textContent = showCustom ? "🎨 Hide Slider" : "🌈 Custom Slider";
      customBtn.setAttribute("aria-expanded", showCustom ? "true" : "false");
      if (window.AUSfx) window.AUSfx.play("tap");
      positionThumbs();
      renderSaved();
    });

    saveBtn.addEventListener("click", function () {
      saveCustomColor(activeHex, activeHex.toUpperCase());
      if (window.AUSfx) window.AUSfx.play("save");
      saveBtn.textContent = "✓ Saved!";
      window.setTimeout(function () { saveBtn.textContent = "+ Save Color"; }, 950);
      renderSaved();
    });

    container.appendChild(wrap);
    syncUI(initialValue);

    return {
      setValue: function (val) {
        activeHex = resolveColor(presets, val, activeHex);
        hsl = hexToHsl(activeHex);
        syncUI(val);
      },
      getHex: function () { return activeHex; },
      refreshSaved: renderSaved
    };
  }

  var api = {
    CUSTOM_KEY: CUSTOM_KEY,
    MAX_SAVED: MAX_SAVED,
    isValidHex: isValidHex,
    normalizeHex: normalizeHex,
    hslToHex: hslToHex,
    hexToHsl: hexToHsl,
    resolveColor: resolveColor,
    loadCustomColors: loadCustomColors,
    saveCustomColor: saveCustomColor,
    removeCustomColor: removeCustomColor,
    resetMemory: resetMemory,
    mountPicker: mountPicker
  };

  root.AUPalette = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
