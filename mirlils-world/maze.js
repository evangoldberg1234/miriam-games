/* Perfect mazes for Planet Maze. Every open cell can reach every other. */
(function (root) {
  var DIRS = [
    { dc: 0, dr: -1, wall: 0, opp: 2 },
    { dc: 1, dr: 0, wall: 1, opp: 3 },
    { dc: 0, dr: 1, wall: 2, opp: 0 },
    { dc: -1, dr: 0, wall: 3, opp: 1 }
  ];

  function index(cols, c, r) {
    return r * cols + c;
  }

  function carve(cols, rows, rng) {
    var random = rng || Math.random;
    var cells = [];
    var r;
    var c;
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        cells.push({ c: c, r: r, walls: [1, 1, 1, 1], seen: false });
      }
    }
    var start = cells[0];
    start.seen = true;
    var stack = [start];
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var options = [];
      var i;
      for (i = 0; i < DIRS.length; i++) {
        var dir = DIRS[i];
        var nc = cur.c + dir.dc;
        var nr = cur.r + dir.dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        var next = cells[index(cols, nc, nr)];
        if (next.seen) continue;
        options.push({ cell: next, dir: dir });
      }
      if (!options.length) {
        stack.pop();
        continue;
      }
      var pick = options[Math.floor(random() * options.length)];
      cur.walls[pick.dir.wall] = 0;
      pick.cell.walls[pick.dir.opp] = 0;
      pick.cell.seen = true;
      stack.push(pick.cell);
    }
    return cells;
  }

  function neighbors(cells, cols, rows, cell) {
    var found = [];
    var i;
    for (i = 0; i < DIRS.length; i++) {
      if (cell.walls[DIRS[i].wall]) continue;
      var nc = cell.c + DIRS[i].dc;
      var nr = cell.r + DIRS[i].dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      found.push(cells[index(cols, nc, nr)]);
    }
    return found;
  }

  function reachableCount(cells, cols, rows) {
    if (!cells.length) return 0;
    var seen = {};
    var queue = [cells[0]];
    seen[0] = true;
    var count = 0;
    while (queue.length) {
      var cur = queue.shift();
      count += 1;
      var near = neighbors(cells, cols, rows, cur);
      var i;
      for (i = 0; i < near.length; i++) {
        var id = index(cols, near[i].c, near[i].r);
        if (seen[id]) continue;
        seen[id] = true;
        queue.push(near[i]);
      }
    }
    return count;
  }

  var api = {
    DIRS: DIRS,
    carve: carve,
    neighbors: neighbors,
    reachableCount: reachableCount
  };

  root.AUMaze = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
