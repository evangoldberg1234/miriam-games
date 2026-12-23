/* Local leaderboard. Profiles on this iPad, plus pretend world pals. No network. */
(function () {
  var store = window.AUStore;
  var draw = window.AUDraw;
  var ui = window.AUUI;

  var PALS = [
    { id: "pal-gumdrop", name: "Gumdrop", portrait: "preset-star", pretend: true, scores: { builds: 24, jumps: 6, visits: 3, calls: 2 } },
    { id: "pal-crystal", name: "Crystal", portrait: "preset-moon", pretend: true, scores: { builds: 8, jumps: 16, visits: 10, calls: 3 } },
    { id: "pal-comet", name: "Comet", portrait: "preset-pilot", pretend: true, scores: { builds: 5, jumps: 9, visits: 4, calls: 14 } },
    { id: "pal-moss", name: "Moss", portrait: "preset-flower", pretend: true, scores: { builds: 14, jumps: 7, visits: 5, calls: 5 } }
  ];

  var TABS = [
    { id: "overall", label: "Overall" },
    { id: "builds", label: "Builds" },
    { id: "explore", label: "Explore" },
    { id: "calls", label: "Calls" }
  ];

  var board = null;
  var kind = "overall";

  function fillFace(node, profile) {
    while (node.firstChild) node.removeChild(node.firstChild);
    if (profile && profile.portrait === "selfie" && profile.selfie) {
      var img = document.createElement("img");
      img.className = "au-selfie";
      img.alt = "";
      img.src = profile.selfie;
      node.appendChild(img);
      return;
    }
    if (draw) node.innerHTML = draw.portraitSvg(profile, (profile && profile.avatars) || []);
  }

  function detail(scores, mode) {
    var src = scores || {};
    var builds = src.builds || 0;
    var jumps = src.jumps || 0;
    var visits = src.visits || 0;
    var calls = src.calls || 0;
    if (mode === "builds") return builds + " placed";
    if (mode === "explore") return visits + " visits · " + jumps + " jumps";
    if (mode === "calls") return calls + " calls";
    return builds + " built · " + (visits + jumps) + " explored";
  }

  function entries() {
    var list = [];
    var profiles = store.profiles();
    var active = store.profile();
    var i;
    for (i = 0; i < profiles.length; i++) {
      list.push({
        id: profiles[i].id,
        name: profiles[i].name,
        profile: profiles[i],
        you: !!(active && profiles[i].id === active.id),
        pretend: false,
        score: store.scoreTotal(profiles[i].scores, kind),
        scores: profiles[i].scores
      });
    }
    for (i = 0; i < PALS.length; i++) {
      list.push({
        id: PALS[i].id,
        name: PALS[i].name,
        profile: PALS[i],
        you: false,
        pretend: true,
        score: store.scoreTotal(PALS[i].scores, kind),
        scores: PALS[i].scores
      });
    }
    return store.rankRows(list);
  }

  function pod(row, place) {
    var node = ui.el("div", "au-pod is-" + place + (row.you ? " is-you" : ""));
    var places = ["1st", "2nd", "3rd"];
    var medals = ["🥇", "🥈", "🥉"];
    node.setAttribute("aria-label", places[place - 1] + ", " + row.name + (row.you ? ", you" : "") + ", " + row.score);
    var face = ui.el("div", "au-pod-face");
    fillFace(face, row.profile);
    if (place === 1) face.appendChild(ui.el("span", "au-crown", "👑"));
    node.appendChild(face);
    node.appendChild(ui.el("p", "au-pod-place", medals[place - 1] + " " + places[place - 1]));
    node.appendChild(ui.el("p", "au-pod-name", row.name));
    if (row.you) node.appendChild(ui.el("p", "au-you", "You"));
    else if (row.pretend) node.appendChild(ui.el("p", "au-pal-tag", "Pretend"));
    node.appendChild(ui.el("p", "au-pod-score", String(row.score)));
    return node;
  }

  function rankLine(row, place) {
    var node = ui.el("div", "au-rank" + (row.you ? " is-you" : ""));
    node.appendChild(ui.el("span", "au-rank-n", String(place)));
    var face = ui.el("div", "au-profile-face");
    fillFace(face, row.profile);
    node.appendChild(face);
    var copy = ui.el("div", "au-profile-copy");
    var title = ui.el("p", "au-profile-name");
    title.appendChild(document.createTextNode(row.name));
    if (row.you) title.appendChild(ui.el("span", "au-you", "You"));
    else if (row.pretend) title.appendChild(ui.el("span", "au-pal-tag", "Pretend"));
    copy.appendChild(title);
    copy.appendChild(ui.el("p", "au-profile-line", detail(row.scores, kind)));
    node.appendChild(copy);
    node.appendChild(ui.el("span", "au-rank-score", String(row.score)));
    return node;
  }

  function closeBoard() {
    if (board && board.parentNode) board.parentNode.removeChild(board);
    board = null;
  }

  function paint() {
    if (!board) return;
    var head = board.querySelector(".au-board-head");
    var body = board.querySelector(".au-modal-body");
    var bar = board.querySelector(".au-modal-bar");
    ui.clear(head);
    ui.clear(body);
    ui.clear(bar);
    head.appendChild(ui.el("h2", "au-modal-title", "🏆 Leaderboard"));
    head.appendChild(ui.el("p", "au-profile-kicker", "Saved on this iPad. Gumdrop, Crystal, Comet & Moss are pretend players."));
    var tabs = ui.el("div", "au-board-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Score");
    var t;
    for (t = 0; t < TABS.length; t++) {
      (function (tab) {
        var b = ui.btn("au-tab" + (kind === tab.id ? " is-on" : ""), tab.label);
        b.setAttribute("aria-pressed", kind === tab.id ? "true" : "false");
        b.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("tap");
          kind = tab.id;
          paint();
        });
        tabs.appendChild(b);
      })(TABS[t]);
    }
    head.appendChild(tabs);
    var rows = entries();
    var podium = ui.el("div", "au-podium");
    var shown = [1, 0, 2];
    var i;
    for (i = 0; i < shown.length; i++) {
      if (rows[shown[i]]) podium.appendChild(pod(rows[shown[i]], shown[i] + 1));
    }
    body.appendChild(podium);
    for (i = 0; i < rows.length; i++) body.appendChild(rankLine(rows[i], i + 1));
    var close = ui.btn("au-btn", "Close");
    close.addEventListener("click", closeBoard);
    bar.appendChild(close);
  }

  function open() {
    if (board) return;
    if (window.AUSfx) window.AUSfx.play("tap");
    kind = "overall";
    board = document.createElement("div");
    board.className = "au-modal au-board";
    board.setAttribute("role", "dialog");
    board.setAttribute("aria-modal", "true");
    board.setAttribute("aria-label", "Leaderboard");
    board.appendChild(ui.el("div", "au-board-head"));
    board.appendChild(ui.el("div", "au-modal-body"));
    board.appendChild(ui.el("div", "au-modal-bar"));
    document.body.appendChild(board);
    paint();
  }

  function mount() {
    var btn = document.getElementById("leaderboard");
    if (!btn) return;
    btn.setAttribute("aria-label", "Leaderboard");
    btn.addEventListener("click", open);
  }

  window.AULeader = { mount: mount, open: open };
})();
