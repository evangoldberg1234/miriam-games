/* Floating touch controls (Virtual Thumbstick + SPACE / JUMP) and bridge to Three.js engine. */
(function (root) {
  var readyWaiters = [];
  var controlsLayer = null;
  var stickBase = null;
  var stickKnob = null;
  var jumpBtn = null;
  var quickBar = null;
  var activeStickPointer = null;
  var stickCenter = { x: 0, y: 0, r: 44 };

  function engine() {
    return root.AUWorld3D || null;
  }

  function whenReady(fn) {
    if (engine()) {
      fn(engine());
      return;
    }
    readyWaiters.push(fn);
  }

  if (typeof window !== "undefined") {
    window.addEventListener("au-world3d-ready", function () {
      var eng = engine();
      if (!eng) return;
      while (readyWaiters.length) {
        var cb = readyWaiters.shift();
        try { cb(eng); } catch (err) { /* ignore */ }
      }
    });
  }

  function setStickVisual(nx, nz) {
    if (!stickKnob) return;
    var maxShift = 34;
    stickKnob.style.transform = "translate(" + Math.round(nx * maxShift) + "px, " + Math.round(nz * maxShift) + "px)";
  }

  function updateStickFromEvent(e) {
    var dx = e.clientX - stickCenter.x;
    var dy = e.clientY - stickCenter.y;
    var dist = Math.hypot(dx, dy);
    var r = stickCenter.r || 44;
    if (dist > r) {
      dx = (dx / dist) * r;
      dy = (dy / dist) * r;
    }
    var nx = dx / r;
    var nz = dy / r;
    setStickVisual(nx, nz);
    var eng = engine();
    if (eng) eng.setStick(nx, nz);
  }

  function resetStick() {
    activeStickPointer = null;
    setStickVisual(0, 0);
    var eng = engine();
    if (eng) eng.setStick(0, 0);
  }

  function mountControls() {
    if (typeof document === "undefined") return;
    controlsLayer = document.getElementById("au-controls-layer");
    stickBase = document.getElementById("au-stick");
    stickKnob = document.getElementById("au-stick-knob");
    jumpBtn = document.getElementById("au-jump-btn");
    quickBar = document.getElementById("au-quick-tools");

    if (jumpBtn) {
      jumpBtn.textContent = "SPACE / JUMP";
      jumpBtn.addEventListener("pointerdown", function (event) {
        event.preventDefault();
        jumpBtn.classList.add("is-down");
        var eng = engine();
        if (eng) eng.jump();
      });
      var upJump = function () { jumpBtn.classList.remove("is-down"); };
      jumpBtn.addEventListener("pointerup", upJump);
      jumpBtn.addEventListener("pointercancel", upJump);
      jumpBtn.addEventListener("pointerleave", upJump);
    }

    if (stickBase) {
      stickBase.addEventListener("pointerdown", function (event) {
        if (event.button && event.button !== 0) return;
        event.preventDefault();
        var rect = stickBase.getBoundingClientRect();
        stickCenter.x = rect.left + rect.width / 2;
        stickCenter.y = rect.top + rect.height / 2;
        stickCenter.r = Math.max(30, rect.width * 0.4);
        activeStickPointer = event.pointerId;
        if (stickBase.setPointerCapture) {
          try { stickBase.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
        }
        updateStickFromEvent(event);
      });
      stickBase.addEventListener("pointermove", function (event) {
        if (activeStickPointer !== event.pointerId) return;
        event.preventDefault();
        updateStickFromEvent(event);
      });
      var endStick = function (event) {
        if (activeStickPointer !== event.pointerId) return;
        resetStick();
      };
      stickBase.addEventListener("pointerup", endStick);
      stickBase.addEventListener("pointercancel", endStick);
    }
  }

  function setControlsVisible(show) {
    if (!controlsLayer) return;
    controlsLayer.hidden = !show;
    if (!show) resetStick();
  }

  function setQuickTools(buttons, opts) {
    if (!quickBar) return;
    while (quickBar.firstChild) quickBar.removeChild(quickBar.firstChild);
    if (!opts || !opts.hideReset) {
      var reset = document.createElement("button");
      reset.type = "button";
      reset.className = "au-tool-pill";
      reset.textContent = "🎥 Reset";
      reset.setAttribute("aria-label", "Reset 3D camera");
      reset.addEventListener("click", function () {
        if (window.AUSfx) window.AUSfx.play("tap");
        var eng = engine();
        if (eng) eng.resetCamera();
      });
      quickBar.appendChild(reset);
    }
    if (!buttons || !buttons.length) return;
    var i;
    for (i = 0; i < buttons.length; i++) {
      quickBar.appendChild(buttons[i]);
    }
  }

  var api = {
    engine: engine,
    whenReady: whenReady,
    mountControls: mountControls,
    setControlsVisible: setControlsVisible,
    setQuickTools: setQuickTools
  };

  root.AU3D = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
