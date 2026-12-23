/* Optional Face ID lock for a saved person.
   Credential ids and PIN hashes stay in localStorage on this device.
   Nothing here is sent to a server. The camera is never opened. */
(function (root) {
  var openIds = {};

  function sha256Hex(message) {
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    function rr(n, x) { return (x >>> n) | (x << (32 - n)); }
    var bytes = [];
    var i;
    for (i = 0; i < message.length; i++) {
      var code = message.charCodeAt(i);
      if (code < 128) bytes.push(code);
      else if (code < 2048) bytes.push(192 | (code >> 6), 128 | (code & 63));
      else bytes.push(224 | (code >> 12), 128 | ((code >> 6) & 63), 128 | (code & 63));
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000);
    var lo = bitLen >>> 0;
    for (i = 3; i >= 0; i--) bytes.push((hi >>> (i * 8)) & 255);
    for (i = 3; i >= 0; i--) bytes.push((lo >>> (i * 8)) & 255);
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var offset;
    for (offset = 0; offset < bytes.length; offset += 64) {
      var w = [];
      for (i = 0; i < 16; i++) {
        w[i] = ((bytes[offset + i * 4] << 24) | (bytes[offset + i * 4 + 1] << 16) | (bytes[offset + i * 4 + 2] << 8) | (bytes[offset + i * 4 + 3])) >>> 0;
      }
      for (i = 16; i < 64; i++) {
        var s0 = (rr(7, w[i - 15]) ^ rr(18, w[i - 15]) ^ (w[i - 15] >>> 3)) >>> 0;
        var s1 = (rr(17, w[i - 2]) ^ rr(19, w[i - 2]) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      var a = H[0];
      var b = H[1];
      var c = H[2];
      var d = H[3];
      var e = H[4];
      var f = H[5];
      var g = H[6];
      var h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = (rr(6, e) ^ rr(11, e) ^ rr(25, e)) >>> 0;
        var ch = ((e & f) ^ ((~e) & g)) >>> 0;
        var t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        var S0 = (rr(2, a) ^ rr(13, a) ^ rr(22, a)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var t2 = (S0 + maj) >>> 0;
        h = g;
        g = f;
        f = e;
        e = (d + t1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0;
      H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0;
      H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0;
      H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0;
      H[7] = (H[7] + h) >>> 0;
    }
    var hex = "";
    for (i = 0; i < 8; i++) hex += ("00000000" + H[i].toString(16)).slice(-8);
    return hex;
  }

  function bytesToB64(buf) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var s = "";
    var i;
    for (i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function b64ToBytes(text) {
    var s = String(text || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s);
    var out = new Uint8Array(bin.length);
    var i;
    for (i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function randomBytes(count) {
    var buf = new Uint8Array(count);
    var cryptoObj = root.crypto || (typeof crypto !== "undefined" ? crypto : null);
    if (!cryptoObj || !cryptoObj.getRandomValues) {
      var i;
      for (i = 0; i < count; i++) buf[i] = Math.floor(Math.random() * 256);
      return buf;
    }
    cryptoObj.getRandomValues(buf);
    return buf;
  }

  function sameText(a, b) {
    if (a.length !== b.length) return false;
    var n = 0;
    var i;
    for (i = 0; i < a.length; i++) n |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return n === 0;
  }

  function pinHash(pin, salt) {
    return sha256Hex(String(salt) + ":" + String(pin));
  }

  function checkPin(lock, pin) {
    if (!lock || !lock.pinHash || !lock.pinSalt) return false;
    if (!/^\d{4}$/.test(pin)) return false;
    return sameText(pinHash(pin, lock.pinSalt), lock.pinHash);
  }

  function createOptions(hostname, challenge, userId, displayName) {
    return {
      publicKey: {
        challenge: challenge,
        rp: { name: "Mirlil's World", id: hostname },
        user: {
          id: userId,
          name: displayName,
          displayName: displayName
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 }
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required"
        },
        timeout: 60000,
        attestation: "none"
      }
    };
  }

  function getOptions(challenge, credentialIdBytes) {
    return {
      publicKey: {
        challenge: challenge,
        allowCredentials: [{
          type: "public-key",
          id: credentialIdBytes,
          transports: ["internal"]
        }],
        userVerification: "required",
        timeout: 60000
      }
    };
  }

  function isLocked(avatar) {
    return !!(avatar && avatar.lock && avatar.lock.on && avatar.lock.pinHash);
  }

  function isOpen(id) {
    return !!openIds[id];
  }

  function markOpen(id) {
    if (id) openIds[id] = true;
  }

  function forget(id) {
    delete openIds[id];
  }

  var supportPromise = null;

  function platformAvailable() {
    if (supportPromise) return supportPromise;
    supportPromise = new Promise(function (resolve) {
      try {
        if (!root.PublicKeyCredential || !root.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
          resolve(false);
          return;
        }
        if (!root.isSecureContext) {
          resolve(false);
          return;
        }
        root.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function (ok) {
          resolve(!!ok);
        }, function () { resolve(false); });
      } catch (err) {
        resolve(false);
      }
    });
    return supportPromise;
  }

  function canceled(err) {
    var name = err && err.name;
    return name === "NotAllowedError" || name === "AbortError";
  }

  var api = {
    sha256Hex: sha256Hex,
    bytesToB64: bytesToB64,
    b64ToBytes: b64ToBytes,
    pinHash: pinHash,
    checkPin: checkPin,
    createOptions: createOptions,
    getOptions: getOptions,
    isLocked: isLocked,
    isOpen: isOpen,
    markOpen: markOpen,
    forget: forget,
    platformAvailable: platformAvailable
  };

  if (typeof document === "undefined") {
    root.AUFace = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    return;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(className, text) {
    var node = el("button", className, text);
    node.type = "button";
    return node;
  }

  function sheet() {
    var rootNode = el("div", "au-modal");
    rootNode.setAttribute("role", "dialog");
    rootNode.setAttribute("aria-modal", "true");
    var body = el("div", "au-modal-body");
    var bar = el("div", "au-modal-bar");
    rootNode.appendChild(body);
    rootNode.appendChild(bar);
    document.body.appendChild(rootNode);
    return {
      root: rootNode,
      body: body,
      bar: bar,
      close: function () {
        if (rootNode.parentNode) rootNode.parentNode.removeChild(rootNode);
      }
    };
  }

  function dots(count) {
    var row = el("div", "au-dots");
    row.setAttribute("aria-label", count + " of 4 digits");
    var i;
    for (i = 0; i < 4; i++) {
      row.appendChild(el("span", "au-dot" + (i < count ? " is-on" : "")));
    }
    return row;
  }

  function pinKeys(onKey) {
    var pad = el("div", "au-pin");
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "ok"];
    var i;
    for (i = 0; i < keys.length; i++) {
      (function (key) {
        var label = key === "back" ? "Delete" : key === "ok" ? "OK" : key;
        var keyBtn = button("au-key", label);
        keyBtn.setAttribute("aria-label", key === "back" ? "Delete digit" : key === "ok" ? "OK" : key);
        keyBtn.addEventListener("click", function () { onKey(key); });
        pad.appendChild(keyBtn);
      })(keys[i]);
    }
    return pad;
  }

  function askPin(box, title, detail, done) {
    var entered = "";
    function paint() {
      box.innerHTML = "";
      box.appendChild(el("h2", "au-modal-title", title));
      box.appendChild(el("p", "au-modal-copy", detail));
      box.appendChild(dots(entered.length));
      box.appendChild(pinKeys(function (key) {
        if (key === "back") entered = entered.slice(0, -1);
        else if (key === "ok") {
          if (entered.length === 4) done(entered);
          return;
        } else if (entered.length < 4) entered += key;
        if (key !== "ok" && entered.length === 4) done(entered);
        else paint();
      }));
    }
    paint();
  }

  function choosePin(box) {
    return new Promise(function (resolve) {
      askPin(box, "Choose a PIN", "Pick 4 digits. They open this profile if Face ID is canceled.", function (first) {
        askPin(box, "Enter the PIN again", "Same 4 digits, so we know they match.", function (second) {
          if (first !== second) {
            box.innerHTML = "";
            box.appendChild(el("h2", "au-modal-title", "Those PINs didn't match"));
            box.appendChild(el("p", "au-modal-copy", "Try the 4 digits again."));
            var again = button("au-btn au-btn-main", "Try again");
            again.addEventListener("click", function () {
              choosePin(box).then(resolve);
            });
            box.appendChild(again);
            return;
          }
          resolve(first);
        });
      });
    });
  }

  function scanView(box, avatar) {
    box.innerHTML = "";
    box.appendChild(el("h2", "au-modal-title", "Face scan"));
    box.appendChild(el("p", "au-modal-copy", "The camera stays off. This is a drawn scan, then your PIN."));
    var frame = el("div", "au-scan");
    var art = el("div", "au-scan-art");
    if (root.AUDraw) art.innerHTML = root.AUDraw.avatarSvg(avatar, avatar.name || "Profile");
    frame.appendChild(art);
    frame.appendChild(el("div", "au-scan-line"));
    box.appendChild(frame);
  }

  function playScan(box, avatar) {
    return new Promise(function (resolve) {
      scanView(box, avatar);
      root.setTimeout(resolve, 1600);
    });
  }

  function withSignal(options, signal) {
    var request = { publicKey: options.publicKey };
    if (signal) request.signal = signal;
    return request;
  }

  function registerFace(avatar, signal) {
    var hostname = root.location && root.location.hostname;
    if (!hostname || !root.navigator || !root.navigator.credentials) {
      return Promise.resolve(null);
    }
    var challenge = randomBytes(32);
    var userId = randomBytes(16);
    var name = avatar.name || "Player";
    var options = createOptions(hostname, challenge, userId, name);
    return root.navigator.credentials.create(withSignal(options, signal)).then(function (cred) {
      if (!cred || !cred.rawId) return null;
      return bytesToB64(cred.rawId);
    });
  }

  function askFace(lock, signal) {
    if (!lock || !lock.credentialId || !root.navigator || !root.navigator.credentials) {
      return Promise.resolve(false);
    }
    var hostname = root.location && root.location.hostname;
    if (!hostname || !root.isSecureContext) return Promise.resolve(false);
    var options = getOptions(randomBytes(32), b64ToBytes(lock.credentialId));
    return root.navigator.credentials.get(withSignal(options, signal)).then(function (cred) {
      return !!cred;
    });
  }

  function putLock(who, lock) {
    if (!who || !root.AUStore) return;
    if (who.profile && root.AUStore.setProfileLock) root.AUStore.setProfileLock(who.id, lock);
    else if (root.AUStore.setAvatarLock) root.AUStore.setAvatarLock(who.id, lock);
    if (lock) markOpen(who.id);
    else forget(who.id);
  }

  function saveLock(avatar, pin, credentialId, scan) {
    var salt = bytesToB64(randomBytes(16));
    var lock = {
      on: true,
      credentialId: credentialId || "",
      pinSalt: salt,
      pinHash: pinHash(pin, salt),
      scan: scan !== false
    };
    putLock(avatar, lock);
    return lock;
  }

  function settings(avatar) {
    var box = sheet();
    box.root.setAttribute("aria-label", "Face ID");
    return new Promise(function (resolve) {
      var settled = false;
      function finish() {
        if (settled) return;
        settled = true;
        if (abort) abort.abort();
        box.close();
        resolve();
      }
      function paint() {
        var current = root.AUStore.avatar(avatar.id) || avatar;
        box.body.innerHTML = "";
        box.bar.innerHTML = "";
        var title = el("h2", "au-modal-title", current.lock && current.lock.on ? "Face ID is on" : "Face ID");
        box.body.appendChild(title);
        if (current.lock && current.lock.on) {
          var detail = current.lock.credentialId
            ? "Face ID opens " + (current.name || "this profile") + ". The PIN still works if Face ID is canceled."
            : "A PIN opens " + (current.name || "this profile") + ". Unlock with Face ID plays a drawn face scan, then asks for the PIN.";
          box.body.appendChild(el("p", "au-modal-copy", detail));
          var offArmed = false;
          var off = button("au-btn au-btn-quiet", "Turn off Face ID");
          off.addEventListener("click", function () {
            if (!offArmed) {
              offArmed = true;
              off.textContent = "Sure?";
              return;
            }
            putLock(current, null);
            finish();
          });
          box.body.appendChild(off);
        } else {
          box.body.appendChild(el("p", "au-modal-copy", "Face ID is off. Set it up with a 4-digit PIN so this profile can always be opened."));
          var setup = button("au-btn au-btn-main", "Set up Face ID");
          setup.addEventListener("click", function () { runSetup(current); });
          box.body.appendChild(setup);
        }
        var closeBtn = button("au-btn", "Close");
        closeBtn.addEventListener("click", finish);
        box.bar.appendChild(closeBtn);
      }
      var abort = typeof root.AbortController === "function" ? new root.AbortController() : null;
      function runSetup(current) {
        box.bar.innerHTML = "";
        var cancel = button("au-btn", "Cancel");
        cancel.addEventListener("click", finish);
        box.bar.appendChild(cancel);
        choosePin(box.body).then(function (pin) {
          if (settled) return;
          box.body.innerHTML = "";
          box.body.appendChild(el("h2", "au-modal-title", "Checking Face ID"));
          box.body.appendChild(el("p", "au-modal-copy", "If this iPad can use Face ID, it will ask next."));
          platformAvailable().then(function (ready) {
            if (settled) return;
            if (!ready) {
              offerScan(current, pin);
              return;
            }
            box.body.innerHTML = "";
            box.body.appendChild(el("h2", "au-modal-title", "Unlock with Face ID"));
            box.body.appendChild(el("p", "au-modal-copy", "Look at the iPad when it asks. You can cancel and keep the PIN."));
            registerFace(current, abort && abort.signal).then(function (credentialId) {
              if (settled) return;
              saveLock(current, pin, credentialId, true);
              box.body.innerHTML = "";
              box.body.appendChild(el("h2", "au-modal-title", credentialId ? "Face ID is on" : "PIN lock is on"));
              box.body.appendChild(el("p", "au-modal-copy", credentialId
                ? "Face ID and the PIN both open " + (current.name || "this profile") + ". They stay on this device."
                : "Face ID didn't finish. The PIN opens " + (current.name || "this profile") + ". You can turn the lock off."));
              box.bar.innerHTML = "";
              var done = button("au-btn au-btn-main", "Done");
              done.addEventListener("click", finish);
              box.bar.appendChild(done);
            }, function () {
              if (settled) return;
              offerKeep(current, pin);
            });
          });
        });
      }
      function offerScan(current, pin) {
        box.body.innerHTML = "";
        box.body.appendChild(el("h2", "au-modal-title", "Use a PIN here"));
        box.body.appendChild(el("p", "au-modal-copy", "The Face ID button will play a drawn face scan, then ask for the PIN. The camera stays off."));
        var save = button("au-btn au-btn-main", "Save PIN lock");
        save.addEventListener("click", function () {
          saveLock(current, pin, "", true);
          finish();
        });
        box.body.appendChild(save);
      }
      function offerKeep(current, pin) {
        box.body.innerHTML = "";
        box.body.appendChild(el("h2", "au-modal-title", "Face ID was canceled"));
        box.body.appendChild(el("p", "au-modal-copy", "Keep the PIN so you can still open this profile, or turn the lock off."));
        var keep = button("au-btn au-btn-main", "Keep the PIN");
        keep.addEventListener("click", function () {
          saveLock(current, pin, "", true);
          finish();
        });
        var drop = button("au-btn", "Turn it off");
        drop.addEventListener("click", finish);
        box.body.appendChild(keep);
        box.body.appendChild(drop);
      }
      paint();
    });
  }

  function unlock(avatar) {
    if (!isLocked(avatar) || isOpen(avatar.id)) return Promise.resolve(true);
    var box = sheet();
    var abort = typeof root.AbortController === "function" ? new root.AbortController() : null;
    var name = avatar.name || "This profile";
    box.root.setAttribute("aria-label", "Unlock " + name);
    return new Promise(function (resolve) {
      var settled = false;
      function finish(ok) {
        if (settled) return;
        settled = true;
        if (!ok && abort) abort.abort();
        if (ok) markOpen(avatar.id);
        box.close();
        resolve(!!ok);
      }
      function showPin(note) {
        if (settled) return;
        box.bar.innerHTML = "";
        var cancel = button("au-btn", "Cancel");
        cancel.addEventListener("click", function () { finish(false); });
        box.bar.appendChild(cancel);
        askPin(box.body, "Enter the PIN", note || ("The PIN opens " + name + "."), function (pin) {
          if (checkPin(avatar.lock, pin)) {
            finish(true);
            return;
          }
          showPin("That's not the PIN. Try again.");
        });
      }
      function showChoices() {
        box.body.innerHTML = "";
        box.bar.innerHTML = "";
        box.body.appendChild(el("h2", "au-modal-title", "Unlock with Face ID"));
        box.body.appendChild(el("p", "au-modal-copy", name + " is locked on this device. Face ID or the PIN will open it."));
        if (root.AUDraw) {
          var art = el("div", "au-lock-art");
          art.innerHTML = root.AUDraw.avatarSvg(avatar, name);
          box.body.appendChild(art);
        }
        var faceBtn = button("au-btn au-btn-main", "Unlock with Face ID");
        var pinBtn = button("au-btn", "Use PIN");
        faceBtn.addEventListener("click", function () {
          faceBtn.disabled = true;
          if (avatar.lock.credentialId) {
            askFace(avatar.lock, abort && abort.signal).then(function (ok) {
              if (ok) finish(true);
              else showPin("Face ID was canceled. Enter the PIN.");
            }, function () {
              showPin("Face ID was canceled. Enter the PIN.");
            });
            return;
          }
          var scan = avatar.lock.scan !== false;
          var next = scan ? playScan(box.body, avatar) : Promise.resolve();
          next.then(function () { showPin("Enter the PIN."); });
        });
        pinBtn.addEventListener("click", function () { showPin("Enter the PIN."); });
        box.bar.appendChild(faceBtn);
        box.bar.appendChild(pinBtn);
      }
      showChoices();
    });
  }

  api.settings = settings;
  api.unlock = unlock;
  root.AUFace = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
