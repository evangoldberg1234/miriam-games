/* Homework signed-out unlock and photo-picker checks.
   Run: node tests/homework-ux.test.js
   Needs google-chrome and python3. */
var { spawn } = require("child_process");
var http = require("http");
var fs = require("fs");
var path = require("path");
var os = require("os");

var ROOT = path.join(__dirname, "..");
var PORT = 8766;
var DEBUG_PORT = 9333;
var PAGE = "http://127.0.0.1:" + PORT + "/homework/index.html";

function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function getJson(url) {
  return new Promise(function (resolve, reject) {
    http.get(url, function (res) {
      var body = "";
      res.on("data", function (chunk) { body += chunk; });
      res.on("end", function () {
        try { resolve(JSON.parse(body)); } catch (err) { reject(err); }
      });
    }).on("error", reject);
  });
}

function chromePath() {
  var candidates = ["google-chrome", "chromium", "chromium-browser", "google-chrome-stable"];
  var i;
  for (i = 0; i < candidates.length; i += 1) {
    try {
      fs.accessSync("/usr/bin/" + candidates[i], fs.constants.X_OK);
      return "/usr/bin/" + candidates[i];
    } catch (err) { /* try the next name */ }
  }
  return "google-chrome";
}

function Cdp(wsUrl) {
  this.ws = new WebSocket(wsUrl);
  this.nextId = 1;
  this.pending = {};
  this.listeners = [];
  var self = this;
  this.ready = new Promise(function (resolve, reject) {
    self.ws.addEventListener("open", resolve);
    self.ws.addEventListener("error", reject);
  });
  this.ws.addEventListener("message", function (event) {
    var msg = JSON.parse(String(event.data));
    if (msg.id && self.pending[msg.id]) {
      var job = self.pending[msg.id];
      delete self.pending[msg.id];
      if (msg.error) job.reject(new Error(msg.error.message || "cdp"));
      else job.resolve(msg.result || {});
      return;
    }
    self.listeners.forEach(function (fn) { fn(msg); });
  });
}

Cdp.prototype.send = function (method, params) {
  var self = this;
  var id = this.nextId;
  this.nextId += 1;
  return this.ready.then(function () {
    return new Promise(function (resolve, reject) {
      self.pending[id] = { resolve: resolve, reject: reject };
      self.ws.send(JSON.stringify({ id: id, method: method, params: params || {} }));
    });
  });
};

Cdp.prototype.on = function (fn) {
  this.listeners.push(fn);
};

Cdp.prototype.close = function () {
  try { this.ws.close(); } catch (err) { /* already closed */ }
};

async function waitFor(fn, label, tries) {
  var n = tries || 40;
  var last;
  while (n > 0) {
    last = await fn();
    if (last) return last;
    n -= 1;
    await wait(150);
  }
  throw new Error("timed out waiting for " + label + (last === undefined ? "" : ": " + last));
}

async function evaluate(cdp, expression) {
  var result = await cdp.send("Runtime.evaluate", {
    expression: expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || "evaluate failed");
  }
  return result.result ? result.result.value : undefined;
}

async function pageState(cdp) {
  return evaluate(cdp, `(() => {
    var app = document.getElementById("app");
    var inputs = Array.prototype.map.call(document.querySelectorAll("input[type=file]"), function (input) {
      return {
        accept: input.getAttribute("accept") || "",
        capture: input.getAttribute("capture"),
        id: input.id || "",
        className: input.className || ""
      };
    });
    return {
      screen: app ? app.getAttribute("data-screen") : "",
      text: app ? app.innerText : "",
      html: app ? app.innerHTML : "",
      token: localStorage.getItem("kidsChat.miriam.token"),
      inputs: inputs,
      errors: window.__hwErrors || []
    };
  })()`);
}

async function main() {
  var problems = [];
  function check(ok, message) {
    if (!ok) problems.push(message);
  }

  var server = spawn("python3", ["-m", "http.server", String(PORT)], {
    cwd: ROOT,
    stdio: "ignore"
  });
  var profile = fs.mkdtempSync(path.join(os.tmpdir(), "hw-ux-"));
  var chrome = spawn(chromePath(), [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--remote-debugging-port=" + DEBUG_PORT,
    "--user-data-dir=" + profile,
    "about:blank"
  ], { stdio: ["ignore", "ignore", "pipe"] });

  var cdp;
  try {
    await waitFor(async function () {
      try {
        var version = await getJson("http://127.0.0.1:" + DEBUG_PORT + "/json/version");
        return version && version.webSocketDebuggerUrl;
      } catch (err) {
        return "";
      }
    }, "chrome debugger");

    var version = await getJson("http://127.0.0.1:" + DEBUG_PORT + "/json/version");
    var browser = new Cdp(version.webSocketDebuggerUrl);
    await browser.ready;
    var created = await browser.send("Target.createTarget", { url: "about:blank" });
    var targets = await getJson("http://127.0.0.1:" + DEBUG_PORT + "/json/list");
    var pageTarget = targets.filter(function (item) { return item.id === created.targetId; })[0];
    if (!pageTarget) throw new Error("missing page target");
    cdp = new Cdp(pageTarget.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: "window.__hwErrors=[];window.addEventListener('error',function(e){window.__hwErrors.push(String(e.message||e.error||'error'));});window.addEventListener('unhandledrejection',function(e){window.__hwErrors.push(String(e.reason||'rejection'));});"
    });

    var intercept401 = false;
    cdp.on(function (msg) {
      if (msg.method !== "Fetch.requestPaused") return;
      var req = msg.params || {};
      var url = (req.request && req.request.url) || "";
      var method = (req.request && req.request.method) || "";
      if (intercept401 && /kid-homework/.test(url) && method === "OPTIONS") {
        cdp.send("Fetch.fulfillRequest", {
          requestId: req.requestId,
          responseCode: 204,
          responseHeaders: [
            { name: "Access-Control-Allow-Origin", value: "*" },
            { name: "Access-Control-Allow-Headers", value: "content-type" },
            { name: "Access-Control-Allow-Methods", value: "POST, OPTIONS" }
          ]
        });
        return;
      }
      if (intercept401 && /kid-homework/.test(url)) {
        cdp.send("Fetch.fulfillRequest", {
          requestId: req.requestId,
          responseCode: 401,
          responseHeaders: [
            { name: "Content-Type", value: "application/json" },
            { name: "Access-Control-Allow-Origin", value: "*" }
          ],
          body: Buffer.from(JSON.stringify({ ok: false, error: "bad_token" })).toString("base64")
        });
        return;
      }
      cdp.send("Fetch.continueRequest", { requestId: req.requestId });
    });
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });

    await cdp.send("Page.navigate", { url: PAGE });
    await waitFor(async function () {
      var state = await pageState(cdp);
      return state.screen ? state : null;
    }, "signed-out homework screen");
    var signedOut = await pageState(cdp);
    check(signedOut.screen === "unlock", "signed-out page should show the unlock screen, got " + signedOut.screen);
    check(/secret code/i.test(signedOut.text), "signed-out page should ask for the secret code");
    check(!/No worksheets yet/.test(signedOut.text), "signed-out page should not pretend the history is empty");
    check(!/Open the chat bubble/.test(signedOut.text), "signed-out page should not send the child to the chat bubble");
    check(signedOut.errors.length === 0, "signed-out page had console errors: " + signedOut.errors.join("; "));
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await cdp.send("Page.navigate", { url: PAGE });
    await waitFor(async function () {
      var state = await pageState(cdp);
      return state.screen === "unlock" ? state : null;
    }, "phone unlock screen");
    var layout = await evaluate(cdp, `(() => {
      var done = document.querySelector(".hw-key-go");
      var fab = document.querySelector(".kc-fab");
      if (!done) return { ok: false, reason: "missing done key" };
      var d = done.getBoundingClientRect();
      var f = fab ? fab.getBoundingClientRect() : null;
      var overlap = f ? !(d.right < f.left || d.left > f.right || d.bottom < f.top || d.top > f.bottom) : false;
      var hit = document.elementFromPoint(d.left + d.width / 2, d.top + d.height / 2);
      return {
        ok: d.top >= 0 && d.bottom <= window.innerHeight && !overlap && hit && done.contains(hit),
        done: { top: d.top, bottom: d.bottom, left: d.left, right: d.right },
        fab: f ? { top: f.top, bottom: f.bottom, left: f.left, right: f.right } : null,
        overlap: overlap,
        hit: hit ? (hit.className || hit.tagName) : "",
        height: window.innerHeight
      };
    })()`);
    check(layout && layout.ok, "phone unlock Done key should be fully visible and tappable, got " + JSON.stringify(layout));

    intercept401 = true;
    await evaluate(cdp, `localStorage.setItem("kidsChat.miriam.token", "expired-fake-token")`);
    await cdp.send("Page.navigate", { url: PAGE });
    await wait(1200);
    var expired = await pageState(cdp);
    check(expired.screen === "unlock", "401 bad_token should prompt for the secret code again, got " + expired.screen);
    check(/secret code/i.test(expired.text), "401 screen should ask for the secret code");
    check(!expired.token, "401 should clear the expired token");

    intercept401 = false;
    await evaluate(cdp, `localStorage.removeItem("kidsChat.miriam.token")`);
    await cdp.send("Page.navigate", { url: PAGE + "?starsmock=1" });
    await waitFor(async function () {
      var state = await pageState(cdp);
      return state.screen === "pick" ? state : null;
    }, "mock pick screen");
    var pick = await pageState(cdp);
    var gallery = pick.inputs.filter(function (input) { return !input.capture; });
    check(gallery.length >= 1, "photo picker should offer a gallery/library input without capture");
    check(/choose/i.test(pick.text) || /photo library/i.test(pick.text) || /gallery/i.test(pick.text), "pick screen should offer choosing an existing photo");
    check(pick.errors.length === 0, "pick screen had console errors: " + pick.errors.join("; "));

    browser.close();
  } finally {
    if (cdp) cdp.close();
    chrome.kill("SIGKILL");
    server.kill("SIGKILL");
  }

  if (problems.length) {
    problems.forEach(function (line) { console.error(line); });
    process.exit(1);
  }
  console.log("Homework UX checks passed.");
}

main().catch(function (err) {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
