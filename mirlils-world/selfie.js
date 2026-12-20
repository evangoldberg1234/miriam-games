/* Profile selfies. The photo stays in localStorage. Nothing here is uploaded. */
(function (root) {
  var SIZE = 256;
  var MAX_URL = 180000;

  function squareCrop(width, height) {
    var sw = Math.max(0, Number(width) || 0);
    var sh = Math.max(0, Number(height) || 0);
    var side = Math.min(sw, sh);
    return {
      sx: (sw - side) / 2,
      sy: (sh - side) / 2,
      side: side
    };
  }

  function isSelfieUrl(value) {
    return typeof value === "string" &&
      value.indexOf("data:image/jpeg;base64,") === 0 &&
      value.length > 30 &&
      value.length < MAX_URL;
  }

  function jpegFromSource(source, mirror) {
    if (typeof document === "undefined") return "";
    var sw = source.videoWidth || source.naturalWidth || source.width;
    var sh = source.videoHeight || source.naturalHeight || source.height;
    var crop = squareCrop(sw, sh);
    if (!crop.side) return "";
    var canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    var ctx = canvas.getContext("2d");
    if (!ctx) return "";
    if (mirror) {
      ctx.translate(SIZE, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, crop.sx, crop.sy, crop.side, crop.side, 0, 0, SIZE, SIZE);
    var url = "";
    try {
      url = canvas.toDataURL("image/jpeg", 0.75);
    } catch (err) {
      return "";
    }
    return isSelfieUrl(url) ? url : "";
  }

  var api = {
    SIZE: SIZE,
    squareCrop: squareCrop,
    isSelfieUrl: isSelfieUrl,
    jpegFromSource: jpegFromSource
  };

  if (typeof document === "undefined") {
    root.AUSelfie = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    return;
  }

  var stream = null;
  var layer = null;
  var onDone = null;
  var settled = false;

  function stopStream(current) {
    var live = current || stream;
    if (!live) return;
    var tracks = live.getTracks ? live.getTracks() : [];
    var i;
    for (i = 0; i < tracks.length; i++) {
      try { tracks[i].stop(); } catch (err) { /* already ended */ }
    }
    if (live === stream) stream = null;
  }

  function clearVideo() {
    if (!layer) return;
    var video = layer.querySelector("video");
    if (!video) return;
    try { video.pause(); } catch (err) { /* ignore */ }
    video.srcObject = null;
  }

  function finish(url) {
    if (settled) return;
    settled = true;
    stopStream();
    clearVideo();
    var done = onDone;
    onDone = null;
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = null;
    if (done) done(url || "");
  }

  function note(text) {
    if (!layer) return;
    var node = layer.querySelector(".au-cam-note");
    if (node) node.textContent = text || "";
  }

  function ring() {
    return layer ? layer.querySelector(".au-cam-ring") : null;
  }

  function showLive(video) {
    var box = ring();
    if (!box) return;
    box.innerHTML = "";
    box.appendChild(video);
  }

  function showStill(url) {
    var box = ring();
    if (!box) return;
    stopStream();
    clearVideo();
    box.innerHTML = "";
    var img = document.createElement("img");
    img.alt = "";
    img.src = url;
    box.appendChild(img);
    var bar = layer.querySelector(".au-cam-bar");
    bar.innerHTML = "";
    var retake = button("Retake");
    var use = button("Use this");
    use.className += " au-btn-main";
    var cancel = button("Cancel");
    retake.addEventListener("click", function () { startCamera(); });
    use.addEventListener("click", function () { finish(url); });
    cancel.addEventListener("click", function () { finish(""); });
    bar.appendChild(retake);
    bar.appendChild(use);
    bar.appendChild(cancel);
    note("Use this photo, or take another.");
  }

  function button(label) {
    var node = document.createElement("button");
    node.type = "button";
    node.className = "au-btn";
    node.textContent = label;
    return node;
  }

  function startCamera() {
    if (!layer) return;
    stopStream();
    clearVideo();
    var video = document.createElement("video");
    video.setAttribute("playsinline", "");
    video.setAttribute("autoplay", "");
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;
    showLive(video);
    buildLiveBar(video);
    var devices = root.navigator && root.navigator.mediaDevices;
    if (!devices || !devices.getUserMedia) {
      note("The camera needs Safari permission. You can allow it in Settings, pick a photo, or use an avatar.");
      return;
    }
    devices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    }).then(function (next) {
      if (!layer || settled) {
        stopStream(next);
        return;
      }
      stream = next;
      video.srcObject = stream;
      var playing = video.play();
      if (playing && playing.catch) playing.catch(function () {});
      note("Look here, then tap Snap.");
    }, function () {
      note("Camera is off. You can allow it in Safari, pick a photo, or use an avatar.");
    });
  }

  function snap(video) {
    if (!video || !video.videoWidth) {
      note("The camera is not ready yet. You can pick a photo, or use an avatar.");
      return;
    }
    var url = jpegFromSource(video, true);
    stopStream();
    clearVideo();
    if (!url) {
      note("That photo did not work. Try again, or use an avatar.");
      startCamera();
      return;
    }
    showStill(url);
  }

  function readFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var url = jpegFromSource(img, false);
        if (!url) {
          note("That photo did not work. Try another, or use an avatar.");
          return;
        }
        showStill(url);
      };
      img.onerror = function () {
        note("That photo did not work. Try another, or use an avatar.");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function buildLiveBar(video) {
    var bar = layer.querySelector(".au-cam-bar");
    bar.innerHTML = "";
    var snapBtn = button("Snap");
    snapBtn.className += " au-btn-main";
    var photo = button("Photo");
    var cancel = button("Cancel");
    var input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.setAttribute("capture", "user");
    input.className = "au-selfie-file";
    input.setAttribute("aria-label", "Choose a photo");
    snapBtn.addEventListener("click", function () {
      if (!stream) startCamera();
      else snap(video);
    });
    photo.addEventListener("click", function () { input.click(); });
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      input.value = "";
      readFile(file);
    });
    cancel.addEventListener("click", function () { finish(""); });
    bar.appendChild(snapBtn);
    bar.appendChild(photo);
    bar.appendChild(cancel);
    bar.appendChild(input);
  }

  function open(opts) {
    if (layer) finish("");
    settled = false;
    onDone = opts && opts.onDone;
    layer = document.createElement("div");
    layer.className = "au-cam";
    layer.setAttribute("role", "dialog");
    layer.setAttribute("aria-modal", "true");
    layer.setAttribute("aria-label", "Take a selfie");
    var stage = document.createElement("div");
    stage.className = "au-cam-stage";
    var box = document.createElement("div");
    box.className = "au-cam-ring";
    stage.appendChild(box);
    var message = document.createElement("p");
    message.className = "au-cam-note";
    message.textContent = "Opening the front camera.";
    var bar = document.createElement("div");
    bar.className = "au-cam-bar";
    layer.appendChild(stage);
    layer.appendChild(message);
    layer.appendChild(bar);
    document.body.appendChild(layer);
    startCamera();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") stopStream();
  });
  root.addEventListener("pagehide", function () { stopStream(); });

  api.open = open;
  api.close = function () { finish(""); };
  api.tracksLive = function () {
    if (!stream || !stream.getTracks) return 0;
    var tracks = stream.getTracks();
    var count = 0;
    var i;
    for (i = 0; i < tracks.length; i++) if (tracks[i].readyState === "live") count += 1;
    return count;
  };
  root.AUSelfie = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
