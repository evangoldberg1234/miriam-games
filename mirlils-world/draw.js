/* SVG drawings for people, houses, and planets. No external images. */
(function (root) {
  var INK = "#24185c";
  var clipN = 0;

  function cat() {
    return root.AUCatalog || {};
  }

  function find(list, id) {
    var i;
    list = list || [];
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function color(list, id, fallback) {
    if (root.AUPalette && root.AUPalette.resolveColor) {
      return root.AUPalette.resolveColor(list, id, fallback);
    }
    if (typeof id === "string" && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(id.trim())) {
      return id.trim();
    }
    var item = find(list, id);
    return item && item.color ? item.color : fallback;
  }

  function attr(map) {
    var out = "";
    var key;
    for (key in map) {
      if (!Object.prototype.hasOwnProperty.call(map, key)) continue;
      if (map[key] == null || map[key] === false) continue;
      out += " " + key + "=\"" + String(map[key]).replace(/"/g, "") + "\"";
    }
    return out;
  }

  function tag(name, map, inner) {
    if (inner == null) return "<" + name + attr(map) + "/>";
    return "<" + name + attr(map) + ">" + inner + "</" + name + ">";
  }

  function esc(text) {
    return String(text || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  function wrap(inner, w, h, label) {
    return "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"" + w + "\" height=\"" + h + "\" viewBox=\"0 0 " + w + " " + h + "\" role=\"img\" aria-label=\"" + esc(label || "Picture") + "\">" + inner + "</svg>";
  }

  function starPoints(cx, cy, r, inner) {
    var pts = [];
    var i;
    for (i = 0; i < 10; i++) {
      var rad = -Math.PI / 2 + i * Math.PI / 5;
      var rr = i % 2 === 0 ? r : inner;
      pts.push((cx + Math.cos(rad) * rr).toFixed(1) + "," + (cy + Math.sin(rad) * rr).toFixed(1));
    }
    return pts.join(" ");
  }

  function eye(cx, cy, kind, side) {
    if (kind === "wink" && side === "left") {
      return tag("path", { d: "M" + (cx - 7) + " " + cy + " Q" + cx + " " + (cy + 6) + " " + (cx + 7) + " " + cy, fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" });
    }
    if (kind === "sleepy") {
      return tag("path", { d: "M" + (cx - 7) + " " + (cy + 2) + " Q" + cx + " " + (cy - 4) + " " + (cx + 7) + " " + (cy + 2), fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" });
    }
    if (kind === "starry") {
      return tag("polygon", { points: starPoints(cx, cy, 8, 3.4), fill: "#ffe14a", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" });
    }
    if (kind === "cool") return "";
    var ry = kind === "wow" ? 9 : 7;
    var rx = kind === "wow" ? 7 : 6;
    return tag("ellipse", { cx: cx, cy: cy, rx: rx, ry: ry, fill: INK }) +
      tag("circle", { cx: cx + 2, cy: cy - 2, r: 2, fill: "#fff" });
  }

  function mouth(kind) {
    if (kind === "wow") return tag("ellipse", { cx: 100, cy: 104, rx: 7, ry: 8, fill: INK });
    if (kind === "sleepy") return tag("path", { d: "M92 102 Q100 106 108 102", fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" });
    return tag("path", { d: "M88 100 Q100 112 112 100", fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" });
  }

  function hairBack(id, color, highlight, length) {
    if (id === "bald") return "";
    var len = Number(length) || 1;
    var ext = Math.max(-18, Math.min(26, Math.round((len - 1) * 56)));
    var streak = highlight
      ? tag("path", { d: "M72 82 Q64 114 66 " + (146 + ext), fill: "none", stroke: highlight, "stroke-width": 7, "stroke-linecap": "round", opacity: "0.85" }) +
        tag("path", { d: "M128 82 Q136 114 134 " + (146 + ext), fill: "none", stroke: highlight, "stroke-width": 7, "stroke-linecap": "round", opacity: "0.85" })
      : "";
    if (id === "short" || id === "pixie") {
      return tag("path", { d: "M62 84 Q60 40 100 36 Q140 40 138 84 Q132 70 100 66 Q68 70 62 84 Z", fill: color }) +
        (id === "pixie" ? tag("polygon", { points: "126,68 144,60 136,80", fill: highlight || color }) : "");
    }
    if (id === "bob" || id === "bangs") {
      return tag("path", { d: "M58 96 Q54 38 100 32 Q146 38 142 96 Q140 " + (118 + ext * 0.4) + " 100 " + (122 + ext * 0.4) + " Q60 " + (118 + ext * 0.4) + " 58 96 Z", fill: color }) +
        (highlight ? tag("path", { d: "M66 84 Q64 106 72 114", fill: "none", stroke: highlight, "stroke-width": 6, "stroke-linecap": "round" }) : "");
    }
    if (id === "layered") {
      return tag("path", { d: "M56 96 Q52 36 100 30 Q148 36 144 96 L152 " + (142 + ext) + " L132 134 L126 " + (152 + ext) + " Q100 136 74 " + (152 + ext) + " L68 134 L48 " + (142 + ext) + " Z", fill: color }) + streak;
    }
    if (id === "long") {
      return tag("path", { d: "M56 92 Q52 36 100 30 Q148 36 144 92 L156 " + (176 + ext) + " Q150 " + (188 + ext) + " 138 " + (176 + ext) + " L128 108 Q100 124 72 108 L62 " + (176 + ext) + " Q50 " + (188 + ext) + " 44 " + (176 + ext) + " Z", fill: color }) + streak;
    }
    if (id === "waves") {
      return tag("path", { d: "M56 90 Q52 36 100 30 Q148 36 144 90 Q158 118 142 142 Q156 " + (162 + ext) + " 136 " + (178 + ext) + " L126 114 Q100 128 74 114 L64 " + (178 + ext) + " Q44 " + (162 + ext) + " 58 142 Q42 118 56 90 Z", fill: color }) + streak;
    }
    if (id === "ponytail") {
      return tag("path", { d: "M128 58 Q166 54 162 118 Q156 " + (146 + ext) + " 140 " + (152 + ext) + " Q144 102 126 84 Z", fill: color }) +
        (highlight ? tag("path", { d: "M144 74 Q156 106 148 " + (136 + ext), fill: "none", stroke: highlight, "stroke-width": 5, "stroke-linecap": "round" }) : "") +
        tag("circle", { cx: 132, cy: 64, r: 8, fill: "#ff5d8f", stroke: INK, "stroke-width": 2 }) +
        tag("path", { d: "M64 84 Q62 42 100 38 Q138 42 136 84 Q124 68 100 66 Q76 68 64 84 Z", fill: color });
    }
    if (id === "curly") {
      var spots = [[70, 58], [100, 42], [130, 58], [56, 86], [144, 86], [68, 112], [132, 112]];
      var out = "";
      var i;
      for (i = 0; i < spots.length; i++) out += tag("circle", { cx: spots[i][0], cy: spots[i][1], r: 18, fill: (highlight && i % 3 === 1) ? highlight : color });
      return out;
    }
    if (id === "puffs") {
      return tag("circle", { cx: 58, cy: 96, r: 22, fill: color }) +
        tag("circle", { cx: 142, cy: 96, r: 22, fill: color }) +
        (highlight ? tag("circle", { cx: 58, cy: 88, r: 8, fill: highlight, opacity: "0.7" }) + tag("circle", { cx: 142, cy: 88, r: 8, fill: highlight, opacity: "0.7" }) : "") +
        tag("path", { d: "M70 70 Q100 40 130 70 Q118 58 100 56 Q82 58 70 70 Z", fill: color });
    }
    if (id === "bun") {
      return tag("circle", { cx: 100, cy: 40, r: 16, fill: color, stroke: INK, "stroke-width": 3 }) +
        (highlight ? tag("circle", { cx: 105, cy: 36, r: 6, fill: highlight, opacity: "0.8" }) : "") +
        tag("path", { d: "M66 86 Q64 48 100 44 Q136 48 134 86 Q126 74 100 72 Q74 74 66 86 Z", fill: color });
    }
    if (id === "braids") {
      return tag("path", { d: "M68 78 Q64 46 100 40 Q136 46 132 78 Q120 66 100 64 Q80 66 68 78 Z", fill: color }) +
        tag("path", { d: "M70 90 Q62 130 66 " + (176 + ext * 0.5) + " Q74 168 78 150 Q80 120 84 96 Z", fill: color }) +
        tag("path", { d: "M130 90 Q138 130 134 " + (176 + ext * 0.5) + " Q126 168 122 150 Q120 120 116 96 Z", fill: color }) +
        streak +
        tag("rect", { x: 60, y: 156 + ext * 0.3, width: 16, height: 8, rx: 3, fill: "#ffe14a" }) +
        tag("rect", { x: 124, y: 156 + ext * 0.3, width: 16, height: 8, rx: 3, fill: "#ffe14a" });
    }
    return "";
  }

  function hairFront(id, color, bangsStyle, highlight) {
    var b = bangsStyle && bangsStyle !== "none" ? bangsStyle : (id === "bangs" ? "straight" : "");
    var h = highlight ? tag("path", { d: "M90 66 Q100 76 110 66", fill: "none", stroke: highlight, "stroke-width": 4, "stroke-linecap": "round" }) : "";
    if (b === "straight") {
      return tag("path", { d: "M66 60 Q100 46 134 60 L132 78 Q100 80 68 78 Z", fill: color }) + h;
    }
    if (b === "side") {
      return tag("path", { d: "M64 62 Q100 46 134 66 Q108 78 68 82 Z", fill: color }) + h;
    }
    if (b === "curtain") {
      return tag("path", { d: "M66 62 Q84 52 100 66 Q86 84 66 86 Z", fill: color }) +
        tag("path", { d: "M134 62 Q116 52 100 66 Q114 84 134 86 Z", fill: color });
    }
    if (b === "wispy") {
      return tag("path", { d: "M70 62 L76 80 L84 66 L94 82 L102 65 L112 81 L122 66 L130 78 L132 60 Q100 48 70 62 Z", fill: color });
    }
    if (id === "bob" || id === "long" || id === "short" || id === "braids" || id === "waves" || id === "layered" || id === "pixie" || id === "ponytail") {
      return tag("path", { d: "M68 74 Q100 98 132 74 Q118 86 100 84 Q82 86 68 74 Z", fill: color }) + h;
    }
    if (id === "curly") return tag("circle", { cx: 100, cy: 62, r: 14, fill: color });
    return "";
  }

  function hat(id, cloth) {
    if (id === "crown") {
      return tag("path", { d: "M70 62 L78 40 L90 58 L100 34 L110 58 L122 40 L130 62 Z", fill: "#ffe14a", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
        tag("circle", { cx: 78, cy: 40, r: 3, fill: "#ff5d8f" }) +
        tag("circle", { cx: 100, cy: 34, r: 3, fill: "#49d6ff" }) +
        tag("circle", { cx: 122, cy: 40, r: 3, fill: "#7b4bff" });
    }
    if (id === "bow") {
      return tag("ellipse", { cx: 78, cy: 52, rx: 12, ry: 8, fill: cloth, stroke: INK, "stroke-width": 3 }) +
        tag("ellipse", { cx: 100, cy: 52, rx: 12, ry: 8, fill: cloth, stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: 89, cy: 52, r: 4, fill: INK });
    }
    if (id === "cap") {
      return tag("path", { d: "M68 70 Q70 42 108 44 Q126 46 124 66 L146 74 Q148 80 140 80 L72 78 Q64 76 68 70 Z", fill: cloth, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" });
    }
    if (id === "flower") {
      var out = "";
      var i;
      for (i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        out += tag("circle", { cx: (100 + Math.cos(a) * 10).toFixed(1), cy: (48 + Math.sin(a) * 10).toFixed(1), r: 6, fill: "#ff5d8f", stroke: INK, "stroke-width": 2 });
      }
      return out + tag("circle", { cx: 100, cy: 48, r: 5, fill: "#ffe14a", stroke: INK, "stroke-width": 2 });
    }
    if (id === "phones") {
      return tag("path", { d: "M72 70 Q72 36 100 34 Q128 36 128 70", fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }) +
        tag("rect", { x: 60, y: 66, width: 16, height: 22, rx: 6, fill: cloth, stroke: INK, "stroke-width": 3 }) +
        tag("rect", { x: 124, y: 66, width: 16, height: 22, rx: 6, fill: cloth, stroke: INK, "stroke-width": 3 });
    }
    if (id === "antenna") {
      return tag("line", { x1: 100, y1: 48, x2: 100, y2: 22, stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }) +
        tag("circle", { cx: 100, cy: 18, r: 7, fill: "#49d6ff", stroke: INK, "stroke-width": 3 });
    }
    return "";
  }

  function pet(id) {
    if (!id || id === "none") return "";
    var g = "";
    if (id === "cat") {
      g = tag("ellipse", { cx: 28, cy: 36, rx: 16, ry: 12, fill: "#f4a261" }) +
        tag("circle", { cx: 26, cy: 20, r: 10, fill: "#f4a261" }) +
        tag("polygon", { points: "18,16 20,6 26,14", fill: "#f4a261", stroke: INK, "stroke-width": 2 }) +
        tag("polygon", { points: "30,14 36,6 34,16", fill: "#f4a261", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 23, cy: 20, r: 1.4, fill: INK }) +
        tag("circle", { cx: 30, cy: 20, r: 1.4, fill: INK });
    } else if (id === "dog") {
      g = tag("ellipse", { cx: 28, cy: 36, rx: 16, ry: 12, fill: "#c68642" }) +
        tag("circle", { cx: 28, cy: 20, r: 11, fill: "#c68642" }) +
        tag("ellipse", { cx: 16, cy: 18, rx: 6, ry: 8, fill: "#8d552f" }) +
        tag("ellipse", { cx: 40, cy: 18, rx: 6, ry: 8, fill: "#8d552f" }) +
        tag("circle", { cx: 24, cy: 20, r: 1.4, fill: INK }) +
        tag("circle", { cx: 32, cy: 20, r: 1.4, fill: INK });
    } else if (id === "bunny") {
      g = tag("ellipse", { cx: 22, cy: 14, rx: 5, ry: 12, fill: "#fff", stroke: INK, "stroke-width": 2 }) +
        tag("ellipse", { cx: 34, cy: 14, rx: 5, ry: 12, fill: "#fff", stroke: INK, "stroke-width": 2 }) +
        tag("ellipse", { cx: 28, cy: 38, rx: 15, ry: 12, fill: "#fff", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 28, cy: 24, r: 10, fill: "#fff", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 24, cy: 24, r: 1.3, fill: INK }) +
        tag("circle", { cx: 32, cy: 24, r: 1.3, fill: INK });
    } else if (id === "dragon") {
      g = tag("ellipse", { cx: 28, cy: 36, rx: 16, ry: 11, fill: "#3cba6a" }) +
        tag("path", { d: "M12 34 Q4 20 14 28", fill: "none", stroke: "#3cba6a", "stroke-width": 4, "stroke-linecap": "round" }) +
        tag("polygon", { points: "16,28 8,16 24,26", fill: "#7d6adf", stroke: INK, "stroke-width": 2 }) +
        tag("polygon", { points: "36,28 48,14 34,24", fill: "#7d6adf", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 40, cy: 22, r: 8, fill: "#3cba6a", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 42, cy: 21, r: 1.3, fill: INK });
    } else if (id === "owl") {
      g = tag("ellipse", { cx: 28, cy: 34, rx: 16, ry: 16, fill: "#8d6a43", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 22, cy: 32, r: 6, fill: "#fff", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 34, cy: 32, r: 6, fill: "#fff", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: 22, cy: 32, r: 2.2, fill: INK }) +
        tag("circle", { cx: 34, cy: 32, r: 2.2, fill: INK }) +
        tag("polygon", { points: "28,36 24,40 32,40", fill: "#ffb703" });
    } else if (id === "star") {
      g = tag("polygon", { points: starPoints(28, 30, 18, 8), fill: "#ffe14a", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }) +
        tag("circle", { cx: 23, cy: 28, r: 1.6, fill: INK }) +
        tag("circle", { cx: 33, cy: 28, r: 1.6, fill: INK }) +
        tag("path", { d: "M24 34 Q28 38 32 34", fill: "none", stroke: INK, "stroke-width": 2, "stroke-linecap": "round" });
    }
    return tag("g", { transform: "translate(150 158)", stroke: INK }, g);
  }

  function outfit(id, cloth, skin) {
    var body = "";
    if (id === "dress") {
      body = tag("path", { d: "M78 132 Q68 160 60 196 L140 196 Q132 160 122 132 Q100 146 78 132 Z", fill: cloth, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
        tag("path", { d: "M86 128 H114 L110 146 H90 Z", fill: cloth, stroke: INK, "stroke-width": 3 });
    } else if (id === "jumpsuit") {
      body = tag("path", { d: "M80 126 H120 L124 168 L112 168 L108 196 H92 L88 168 L76 168 Z", fill: cloth, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
        tag("rect", { x: 96, y: 150, width: 8, height: 18, rx: 2, fill: "#ffe14a" });
    } else if (id === "hoodie") {
      body = tag("path", { d: "M78 128 H122 L128 188 H108 L104 204 H96 L92 188 H72 Z", fill: cloth, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
        tag("path", { d: "M88 150 H112 L108 164 H92 Z", fill: "#fff", opacity: "0.55" });
    } else if (id === "cape") {
      body = tag("path", { d: "M82 128 H118 L122 176 H108 L104 200 H96 L92 176 H78 Z", fill: cloth, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
        tag("path", { d: "M96 128 L100 168 L104 128", fill: "none", stroke: "#ffe14a", "stroke-width": 3 });
    } else if (id === "spacesuit") {
      body = tag("path", { d: "M74 124 H126 Q136 150 130 186 H108 L104 204 H96 L92 186 H70 Q64 150 74 124 Z", fill: cloth, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
        tag("rect", { x: 90, y: 146, width: 20, height: 16, rx: 4, fill: "#16356b" }) +
        tag("circle", { cx: 100, cy: 154, r: 3, fill: "#7dffa0" });
    } else if (id === "overalls") {
      body = tag("path", { d: "M80 150 H120 L124 188 H110 L106 204 H94 L90 188 H76 Z", fill: cloth, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
        tag("path", { d: "M86 128 H114 L110 152 H90 Z", fill: "#fffdf8", stroke: INK, "stroke-width": 3 }) +
        tag("path", { d: "M90 128 L84 156", fill: "none", stroke: cloth, "stroke-width": 5 }) +
        tag("path", { d: "M110 128 L116 156", fill: "none", stroke: cloth, "stroke-width": 5 });
    }
    var arms = tag("path", { d: "M78 136 Q58 154 64 174", fill: "none", stroke: skin, "stroke-width": 8, "stroke-linecap": "round" }) +
      tag("path", { d: "M122 136 Q142 154 136 174", fill: "none", stroke: skin, "stroke-width": 8, "stroke-linecap": "round" });
    return arms + body;
  }

  function avatarInner(av) {
    var c = cat();
    av = av || {};
    var skin = color(c.skins, av.skin, "#fdc9a3");
    var hairColor = color(c.hairColors, av.hairColor, "#7b4bff");
    var hairHi = av.hairHighlight ? color(c.hairColors, av.hairHighlight, av.hairHighlight) : "";
    var cloth = color(c.clothColors, av.outfitColor, "#ff5d8f");
    var hatTint = av.hatColor ? color(c.clothColors, av.hatColor, cloth) : cloth;
    var hair = av.hair || "bob";
    var eyes = av.eyes || "happy";
    var look = av.outfit || "dress";
    var hasLayered = (av.top && av.top !== "none") || (av.bottom && av.bottom !== "none");
    var topCol = av.topColor ? color(c.clothColors, av.topColor, cloth) : cloth;
    var botCol = av.bottomColor ? color(c.clothColors, av.bottomColor, "#3d7eff") : "#3d7eff";
    var jackCol = av.jacketColor ? color(c.clothColors, av.jacketColor, "#2f7de1") : "#2f7de1";
    var shoeCol = av.shoeColor ? color(c.clothColors, av.shoeColor, "#2c225a") : "#2c225a";
    var parts = [];
    parts.push(tag("ellipse", { cx: 100, cy: 224, rx: 46, ry: 8, fill: "rgba(36,24,92,0.16)" }));
    if (look === "cape" && !hasLayered) {
      parts.push(tag("path", { d: "M70 130 Q48 170 62 210 L138 210 Q152 170 130 130 Q100 150 70 130 Z", fill: cloth, opacity: "0.95", stroke: INK, "stroke-width": 3 }));
    }
    if (look === "hoodie" && !hasLayered) {
      parts.push(tag("path", { d: "M62 96 Q58 40 100 36 Q142 40 138 96 Q150 110 140 120 L60 120 Q50 110 62 96 Z", fill: cloth, stroke: INK, "stroke-width": 3 }));
    }
    parts.push(hairBack(hair, hairColor, hairHi, av.hairLength));
    if (hasLayered) {
      var arms = tag("path", { d: "M78 136 Q58 154 64 174", fill: "none", stroke: skin, "stroke-width": 8, "stroke-linecap": "round" }) +
        tag("path", { d: "M122 136 Q142 154 136 174", fill: "none", stroke: skin, "stroke-width": 8, "stroke-linecap": "round" });
      parts.push(arms);
      var botShape = (av.bottom === "skirt" || av.bottom === "tutu")
        ? tag("path", { d: "M78 162 H122 L138 198 H62 Z", fill: botCol, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" })
        : tag("path", { d: "M80 160 H120 L122 204 H106 L100 180 L94 204 H78 Z", fill: botCol, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" });
      parts.push(botShape);
      parts.push(tag("path", { d: "M76 126 H124 L120 164 H80 Z", fill: topCol, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }));
    } else {
      parts.push(outfit(look, cloth, skin));
    }
    if (av.jacket && av.jacket !== "none") {
      parts.push(tag("path", { d: "M72 126 H86 V176 H70 Z", fill: jackCol, stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }));
      parts.push(tag("path", { d: "M114 126 H128 L130 176 H114 Z", fill: jackCol, stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }));
    }
    parts.push(tag("ellipse", { cx: 88, cy: 208, rx: 10, ry: 5, fill: shoeCol, stroke: INK, "stroke-width": 2 }));
    parts.push(tag("ellipse", { cx: 112, cy: 208, rx: 10, ry: 5, fill: shoeCol, stroke: INK, "stroke-width": 2 }));
    parts.push(tag("circle", { cx: 100, cy: 86, r: 36, fill: skin, stroke: INK, "stroke-width": 3 }));
    parts.push(hairFront(hair, hairColor, av.bangs, hairHi));
    if (eyes === "cool") {
      parts.push(tag("rect", { x: 74, y: 76, width: 52, height: 16, rx: 8, fill: INK }));
      parts.push(tag("rect", { x: 80, y: 80, width: 14, height: 5, rx: 2, fill: "rgba(255,255,255,0.45)" }));
    } else {
      parts.push(eye(86, 84, eyes, "left"));
      parts.push(eye(114, 84, eyes, "right"));
    }
    parts.push(tag("ellipse", { cx: 76, cy: 98, rx: 6, ry: 3.5, fill: "#ff8fab", opacity: "0.75" }));
    parts.push(tag("ellipse", { cx: 124, cy: 98, rx: 6, ry: 3.5, fill: "#ff8fab", opacity: "0.75" }));
    parts.push(mouth(eyes));
    parts.push(hat(av.hat, hatTint));
    if (look === "spacesuit" && !hasLayered) {
      parts.push(tag("circle", { cx: 100, cy: 86, r: 40, fill: "none", stroke: "#d7ecff", "stroke-width": 4 }));
      parts.push(tag("path", { d: "M78 64 Q100 52 122 64", fill: "none", stroke: "rgba(255,255,255,0.8)", "stroke-width": 3, "stroke-linecap": "round" }));
    }
    parts.push(pet(av.pet));
    return parts.join("");
  }

  function avatarSvg(av, label) {
    return wrap(avatarInner(av), 220, 250, label || "Avatar");
  }

  var GRID = { x: 48, y: 236, w: 544, h: 270, cols: 4, rows: 3, vbW: 640, vbH: 560 };

  function cellBox(c, r) {
    var w = GRID.w / GRID.cols;
    var h = GRID.h / GRID.rows;
    var x = GRID.x + c * w;
    var y = GRID.y + r * h;
    return { x: x + 10, y: y + 8, w: w - 20, h: h - 14, cx: x + w / 2, cy: y + h / 2 };
  }

  function piece(kind, b) {
    var x = b.x;
    var y = b.y;
    var w = b.w;
    var h = b.h;
    if (kind === "bed") {
      return tag("rect", { x: x, y: y + h * 0.28, width: w, height: h * 0.6, rx: 8, fill: "#fff", stroke: INK, "stroke-width": 3 }) +
        tag("rect", { x: x, y: y + h * 0.18, width: w * 0.18, height: h * 0.74, rx: 6, fill: "#7c5cff", stroke: INK, "stroke-width": 3 }) +
        tag("rect", { x: x + w * 0.22, y: y + h * 0.36, width: w * 0.28, height: h * 0.28, rx: 6, fill: "#d9f1ff", stroke: INK, "stroke-width": 2 }) +
        tag("path", { d: "M" + (x + w * 0.5) + " " + (y + h * 0.55) + " H" + (x + w - 4) + " V" + (y + h * 0.82) + " H" + (x + w * 0.5) + " Z", fill: "#ff8fb8", stroke: INK, "stroke-width": 2 });
    }
    if (kind === "couch") {
      return tag("rect", { x: x, y: y + h * 0.28, width: w, height: h * 0.55, rx: 12, fill: "#ff8a3d", stroke: INK, "stroke-width": 3 }) +
        tag("rect", { x: x + 6, y: y + h * 0.4, width: w * 0.38, height: h * 0.28, rx: 6, fill: "#ffd0a8" }) +
        tag("rect", { x: x + w * 0.5, y: y + h * 0.4, width: w * 0.38, height: h * 0.28, rx: 6, fill: "#ffd0a8" });
    }
    if (kind === "lamp") {
      return tag("ellipse", { cx: b.cx, cy: y + h * 0.86, rx: w * 0.28, ry: 8, fill: "rgba(255,225,74,0.55)" }) +
        tag("rect", { x: b.cx - 3, y: y + h * 0.42, width: 6, height: h * 0.4, fill: INK }) +
        tag("path", { d: "M" + (b.cx - w * 0.28) + " " + (y + h * 0.46) + " L" + b.cx + " " + (y + 4) + " L" + (b.cx + w * 0.28) + " " + (y + h * 0.46) + " Z", fill: "#ffe14a", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" });
    }
    if (kind === "rug") {
      return tag("ellipse", { cx: b.cx, cy: b.cy, rx: w * 0.46, ry: h * 0.36, fill: "#ff5d8f", stroke: INK, "stroke-width": 3 }) +
        tag("ellipse", { cx: b.cx, cy: b.cy, rx: w * 0.28, ry: h * 0.18, fill: "none", stroke: "#ffe14a", "stroke-width": 3 });
    }
    if (kind === "plant") {
      return tag("path", { d: "M" + (b.cx - 12) + " " + (y + h) + " L" + (b.cx - 6) + " " + (y + h * 0.55) + " L" + (b.cx + 6) + " " + (y + h * 0.55) + " L" + (b.cx + 12) + " " + (y + h) + " Z", fill: "#e07a4c", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: b.cx - 14, cy: y + h * 0.42, r: 12, fill: "#2f9e57", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: b.cx + 14, cy: y + h * 0.4, r: 12, fill: "#3cba6a", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: b.cx, cy: y + h * 0.24, r: 14, fill: "#1f8a45", stroke: INK, "stroke-width": 2 });
    }
    if (kind === "window") {
      return tag("rect", { x: x + w * 0.15, y: y, width: w * 0.7, height: h * 0.92, rx: 8, fill: "#bfe9ff", stroke: INK, "stroke-width": 3 }) +
        tag("line", { x1: b.cx, y1: y, x2: b.cx, y2: y + h * 0.92, stroke: INK, "stroke-width": 3 }) +
        tag("line", { x1: x + w * 0.15, y1: y + h * 0.46, x2: x + w * 0.85, y2: y + h * 0.46, stroke: INK, "stroke-width": 3 });
    }
    if (kind === "shelf") {
      var books = "";
      var colors = ["#ff5d8f", "#3d7eff", "#ffb703", "#3cba6a", "#9b5de5"];
      var i;
      for (i = 0; i < 5; i++) {
        books += tag("rect", { x: x + 8 + i * (w * 0.16), y: y + h * 0.18, width: w * 0.12, height: h * 0.32, fill: colors[i], stroke: INK, "stroke-width": 2 });
      }
      return books + tag("rect", { x: x, y: y + h * 0.48, width: w, height: 6, fill: "#8a5a3b", stroke: INK, "stroke-width": 2 }) +
        tag("rect", { x: x, y: y + h * 0.82, width: w, height: 6, fill: "#8a5a3b", stroke: INK, "stroke-width": 2 });
    }
    if (kind === "table") {
      return tag("rect", { x: x, y: y + h * 0.35, width: w, height: 10, rx: 3, fill: "#c68642", stroke: INK, "stroke-width": 3 }) +
        tag("rect", { x: x + 8, y: y + h * 0.45, width: 6, height: h * 0.4, fill: INK }) +
        tag("rect", { x: x + w - 14, y: y + h * 0.45, width: 6, height: h * 0.4, fill: INK });
    }
    if (kind === "chair") {
      return tag("rect", { x: b.cx - w * 0.22, y: y + h * 0.1, width: w * 0.44, height: h * 0.4, rx: 6, fill: "#2f7de1", stroke: INK, "stroke-width": 3 }) +
        tag("rect", { x: b.cx - w * 0.22, y: y + h * 0.48, width: w * 0.44, height: 8, fill: "#2f7de1", stroke: INK, "stroke-width": 2 }) +
        tag("rect", { x: b.cx - w * 0.18, y: y + h * 0.56, width: 5, height: h * 0.3, fill: INK }) +
        tag("rect", { x: b.cx + w * 0.1, y: y + h * 0.56, width: 5, height: h * 0.3, fill: INK });
    }
    if (kind === "art") {
      return tag("rect", { x: x + w * 0.12, y: y, width: w * 0.76, height: h * 0.9, rx: 6, fill: "#fff", stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: b.cx, cy: y + h * 0.4, r: Math.min(w, h) * 0.18, fill: "#ffe14a", stroke: INK, "stroke-width": 2 }) +
        tag("path", { d: "M" + (x + w * 0.22) + " " + (y + h * 0.75) + " L" + b.cx + " " + (y + h * 0.5) + " L" + (x + w * 0.78) + " " + (y + h * 0.75) + " Z", fill: "#3cba6a", stroke: INK, "stroke-width": 2 });
    }
    if (kind === "flowers") {
      return tag("path", { d: "M" + (b.cx - 8) + " " + (y + h) + " L" + (b.cx - 4) + " " + (y + h * 0.5) + " L" + (b.cx + 4) + " " + (y + h * 0.5) + " L" + (b.cx + 8) + " " + (y + h) + " Z", fill: "#7ec8ff", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: b.cx - 14, cy: y + h * 0.32, r: 8, fill: "#ff5d8f", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: b.cx + 14, cy: y + h * 0.3, r: 8, fill: "#ffb703", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: b.cx, cy: y + h * 0.18, r: 8, fill: "#9b5de5", stroke: INK, "stroke-width": 2 });
    }
    if (kind === "petbed") {
      return tag("ellipse", { cx: b.cx, cy: b.cy + 6, rx: w * 0.4, ry: h * 0.32, fill: "#ffd0ef", stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: b.cx - 6, cy: b.cy, r: 6, fill: "#f4a261", stroke: INK, "stroke-width": 2 }) +
        tag("circle", { cx: b.cx + 8, cy: b.cy + 2, r: 5, fill: "#f4a261", stroke: INK, "stroke-width": 2 });
    }
    return "";
  }

  var LAYER = { rug: 0, petbed: 1, table: 2, bed: 2, couch: 2, chair: 2, flowers: 3, plant: 3, shelf: 3, window: 4, art: 4, lamp: 5 };

  function roof(style, trim) {
    if (style === "tree") {
      return tag("rect", { x: 18, y: 250, width: 28, height: 270, rx: 10, fill: "#8a5a3b", stroke: INK, "stroke-width": 3 }) +
        tag("rect", { x: 594, y: 250, width: 28, height: 270, rx: 10, fill: "#8a5a3b", stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: 180, cy: 120, r: 70, fill: "#2f9e57", stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: 320, cy: 78, r: 84, fill: "#3cba6a", stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: 460, cy: 120, r: 70, fill: "#1f8a45", stroke: INK, "stroke-width": 3 });
    }
    if (style === "castle") {
      var mer = "";
      var i;
      for (i = 0; i < 8; i++) mer += tag("rect", { x: 70 + i * 66, y: 78, width: 34, height: 36, fill: trim, stroke: INK, "stroke-width": 3 });
      return tag("rect", { x: 60, y: 108, width: 520, height: 70, fill: trim, stroke: INK, "stroke-width": 4 }) + mer +
        tag("rect", { x: 300, y: 36, width: 40, height: 80, fill: trim, stroke: INK, "stroke-width": 3 }) +
        tag("polygon", { points: "292,36 320,12 348,36", fill: "#e23b4a", stroke: INK, "stroke-width": 3 });
    }
    if (style === "ship") {
      return tag("ellipse", { cx: 320, cy: 150, rx: 250, ry: 90, fill: trim, stroke: INK, "stroke-width": 4 }) +
        tag("ellipse", { cx: 320, cy: 120, rx: 120, ry: 70, fill: "#d7ecff", stroke: INK, "stroke-width": 4 }) +
        tag("circle", { cx: 180, cy: 150, r: 16, fill: "#16356b", stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: 460, cy: 150, r: 16, fill: "#ffe14a", stroke: INK, "stroke-width": 3 }) +
        tag("polygon", { points: "40,180 90,150 90,210", fill: trim, stroke: INK, "stroke-width": 3 }) +
        tag("polygon", { points: "600,180 550,150 550,210", fill: trim, stroke: INK, "stroke-width": 3 });
    }
    if (style === "candy") {
      return tag("polygon", { points: "320,24 70,170 570,170", fill: "#ff8fb8", stroke: INK, "stroke-width": 4, "stroke-linejoin": "round" }) +
        tag("polygon", { points: "320,24 200,170 280,170", fill: "#fff", opacity: "0.55" }) +
        tag("polygon", { points: "320,24 400,170 470,170", fill: "#fff", opacity: "0.35" }) +
        tag("circle", { cx: 150, cy: 150, r: 18, fill: "#7c5cff", stroke: INK, "stroke-width": 3 }) +
        tag("circle", { cx: 490, cy: 148, r: 16, fill: "#ffe14a", stroke: INK, "stroke-width": 3 });
    }
    if (style === "cloud") {
      return tag("ellipse", { cx: 220, cy: 130, rx: 90, ry: 54, fill: "#fff", stroke: INK, "stroke-width": 3 }) +
        tag("ellipse", { cx: 320, cy: 100, rx: 110, ry: 64, fill: "#fff", stroke: INK, "stroke-width": 3 }) +
        tag("ellipse", { cx: 430, cy: 132, rx: 90, ry: 52, fill: "#fff", stroke: INK, "stroke-width": 3 });
    }
    return tag("polygon", { points: "320,20 64,172 576,172", fill: trim, stroke: INK, "stroke-width": 4, "stroke-linejoin": "round" }) +
      tag("rect", { x: 470, y: 58, width: 28, height: 64, rx: 4, fill: "#c45a4a", stroke: INK, "stroke-width": 3 }) +
      tag("rect", { x: 462, y: 46, width: 44, height: 16, rx: 3, fill: "#8a5a3b", stroke: INK, "stroke-width": 3 });
  }

  function houseSvg(house, avatars, label) {
    var c = cat();
    house = house || {};
    var wall = color(c.walls, house.wall, "#ffe0f0");
    var trim = color(c.trims, house.trim, "#7c5cff");
    var parts = [];
    parts.push(tag("rect", { x: 32, y: 150, width: 576, height: 384, rx: 26, fill: wall, stroke: INK, "stroke-width": 4 }));
    parts.push(tag("rect", { x: 40, y: 326, width: 560, height: 196, fill: trim }));
    parts.push(tag("rect", { x: 40, y: 326, width: 560, height: 10, fill: "rgba(255,255,255,0.35)" }));
    parts.push(roof(house.style || "cottage", trim));
    var items = (house.items || []).slice().sort(function (a, b) {
      return (LAYER[a.kind] || 0) - (LAYER[b.kind] || 0);
    });
    var i;
    for (i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.c == null || item.r == null) continue;
      if (item.c < 0 || item.r < 0 || item.c >= GRID.cols || item.r >= GRID.rows) continue;
      parts.push(piece(item.kind, cellBox(item.c, item.r)));
    }
    var guests = house.guests || [];
    var shown = [];
    for (i = 0; i < guests.length && shown.length < 4; i++) {
      var who = find(avatars || [], guests[i]);
      if (who) shown.push(who);
    }
    for (i = 0; i < shown.length; i++) {
      var gw = 118;
      var gh = 142;
      var left = 48;
      var right = 640 - 48 - gw;
      var gx = shown.length === 1 ? (640 - gw) / 2 : left + i * ((right - left) / (shown.length - 1));
      parts.push("<svg x=\"" + Math.round(gx) + "\" y=\"386\" width=\"" + gw + "\" height=\"" + gh + "\" viewBox=\"0 0 220 250\">" + avatarInner(shown[i]) + "</svg>");
    }
    return wrap(parts.join(""), 640, 560, label || house.name || "House");
  }

  function biomeOf(id) {
    return find(cat().biomes, id) || { id: "candy", sky: "#ffd6f2", ground: "#ff7ab8", accent: "#fff1a8", deep: "#e4548f" };
  }

  function skyDots() {
    var dots = [[48, 36], [110, 78], [180, 28], [250, 70], [400, 34], [470, 86], [540, 40], [590, 92], [80, 130], [520, 140]];
    var out = "";
    var i;
    for (i = 0; i < dots.length; i++) {
      out += tag("circle", { cx: dots[i][0], cy: dots[i][1], r: i % 3 === 0 ? 2.4 : 1.6, fill: "#fff" });
    }
    return out;
  }

  function surfacePoint(t) {
    var clamped = Math.max(0, Math.min(1, Number(t) || 0));
    var x = 230 + clamped * 180;
    var dx = x - 320;
    var r = 180;
    var y = 400 - Math.sqrt(Math.max(0, r * r - dx * dx));
    return { x: x, y: y, t: clamped };
  }

  function planetSurface(biome, id) {
    var g = biome.ground;
    var a = biome.accent;
    var d = biome.deep;
    var body = tag("circle", { cx: 320, cy: 400, r: 180, fill: g });
    var detail = "";
    if (biome.id === "ocean") {
      detail = tag("path", { d: "M150 400 Q220 370 290 400 T450 400 T520 410 V580 H140 Z", fill: a }) +
        tag("ellipse", { cx: 250, cy: 360, rx: 36, ry: 16, fill: "#f2d38a" }) +
        tag("ellipse", { cx: 400, cy: 430, rx: 50, ry: 18, fill: "#7dffa0" });
    } else if (biome.id === "crystal") {
      detail = tag("polygon", { points: "300,280 340,250 360,310 300,320", fill: a }) +
        tag("polygon", { points: "240,390 280,340 300,420 230,430", fill: "#fff" }) +
        tag("polygon", { points: "400,360 460,340 450,430 380,420", fill: d }) +
        tag("polygon", { points: "330,450 370,410 400,470 320,480", fill: a });
    } else if (biome.id === "forest") {
      detail = tag("circle", { cx: 250, cy: 430, r: 36, fill: d }) +
        tag("circle", { cx: 320, cy: 400, r: 48, fill: a }) +
        tag("circle", { cx: 400, cy: 440, r: 34, fill: d }) +
        tag("rect", { x: 308, y: 430, width: 10, height: 30, fill: "#6b3a1f" });
    } else if (biome.id === "candy") {
      detail = tag("rect", { x: 140, y: 340, width: 360, height: 28, fill: "#fff", opacity: "0.65" }) +
        tag("rect", { x: 140, y: 400, width: 360, height: 22, fill: a }) +
        tag("circle", { cx: 230, cy: 470, r: 16, fill: "#fff" }) +
        tag("circle", { cx: 400, cy: 300, r: 14, fill: "#ffe14a" }) +
        tag("circle", { cx: 450, cy: 460, r: 18, fill: "#fff" });
    } else if (biome.id === "desert") {
      detail = tag("path", { d: "M150 430 Q230 360 320 430 T500 440 V580 H150 Z", fill: d }) +
        tag("path", { d: "M160 480 Q250 430 340 490 T520 500 V580 H160 Z", fill: a }) +
        tag("circle", { cx: 360, cy: 340, r: 16, fill: "#fff4c2" });
    } else if (biome.id === "cloud") {
      detail = tag("ellipse", { cx: 250, cy: 390, rx: 50, ry: 28, fill: "#fff" }) +
        tag("ellipse", { cx: 340, cy: 360, rx: 60, ry: 32, fill: "#fff" }) +
        tag("ellipse", { cx: 420, cy: 420, rx: 48, ry: 26, fill: d });
    } else {
      detail = tag("ellipse", { cx: 280, cy: 360, rx: 70, ry: 28, fill: "#ff8ad4", opacity: "0.8", transform: "rotate(-20 280 360)" }) +
        tag("ellipse", { cx: 390, cy: 430, rx: 80, ry: 26, fill: "#7f8cff", opacity: "0.85", transform: "rotate(18 390 430)" }) +
        tag("circle", { cx: 250, cy: 450, r: 2, fill: "#fff" }) +
        tag("circle", { cx: 360, cy: 320, r: 2, fill: "#fff" }) +
        tag("circle", { cx: 430, cy: 390, r: 1.6, fill: "#fff" });
    }
    return body + tag("g", { "clip-path": "url(#" + id + ")" }, detail);
  }

  function miniHouse(wall, trim) {
    return tag("polygon", { points: "32,28 4,48 60,48", fill: trim, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }) +
      tag("rect", { x: 10, y: 46, width: 44, height: 32, rx: 4, fill: wall, stroke: INK, "stroke-width": 3 }) +
      tag("rect", { x: 26, y: 58, width: 12, height: 20, fill: trim });
  }

  function planetSvg(planet, houses, avatars, label) {
    planet = planet || {};
    var biome = biomeOf(planet.biome);
    var id = "au-planet-" + (clipN++);
    var parts = [];
    parts.push(tag("rect", { width: 640, height: 560, fill: biome.sky }));
    if (planet.stars !== false) parts.push(skyDots());
    if (planet.glow !== false) {
      parts.push(tag("circle", { cx: 320, cy: 400, r: 206, fill: "none", stroke: biome.accent, "stroke-width": 18, opacity: "0.55" }));
    }
    if (planet.rings) {
      parts.push(tag("ellipse", { cx: 320, cy: 400, rx: 250, ry: 46, fill: "none", stroke: "rgba(255,255,255,0.8)", "stroke-width": 12, transform: "rotate(-16 320 400)" }));
      parts.push(tag("ellipse", { cx: 320, cy: 400, rx: 230, ry: 34, fill: "none", stroke: biome.accent, "stroke-width": 6, transform: "rotate(-16 320 400)" }));
    }
    parts.push(tag("clipPath", { id: id }, tag("circle", { cx: 320, cy: 400, r: 180 })));
    parts.push(planetSurface(biome, id));
    parts.push(tag("ellipse", { cx: 320, cy: 520, rx: 150, ry: 18, fill: "rgba(36,24,92,0.13)" }));
    var moons = Math.max(0, Math.min(3, Number(planet.moons) || 0));
    var moonPos = [[118, 150], [530, 120], [90, 230]];
    var m;
    for (m = 0; m < moons; m++) {
      parts.push(tag("circle", { cx: moonPos[m][0], cy: moonPos[m][1], r: 22 - m * 4, fill: "#fff6d4", stroke: INK, "stroke-width": 3 }));
      parts.push(tag("circle", { cx: moonPos[m][0] - 6, cy: moonPos[m][1] - 4, r: 4, fill: "#f0e2b0" }));
    }
    var placedH = planet.houses || [];
    var i;
    for (i = 0; i < placedH.length; i++) {
      var spot = surfacePoint(placedH[i].t);
      var house = find(houses || [], placedH[i].id);
      var wall = house ? color(cat().walls, house.wall, "#fff6e8") : "#fff6e8";
      var trim = house ? color(cat().trims, house.trim, "#7c5cff") : "#7c5cff";
      parts.push(tag("g", { transform: "translate(" + (spot.x - 32) + " " + (spot.y - 78) + ")" }, miniHouse(wall, trim)));
    }
    var placedP = planet.people || [];
    for (i = 0; i < placedP.length; i++) {
      var who = find(avatars || [], placedP[i].id);
      if (!who) continue;
      var at = surfacePoint(placedP[i].t);
      parts.push("<svg x=\"" + Math.round(at.x - 28) + "\" y=\"" + Math.round(at.y - 70) + "\" width=\"56\" height=\"70\" viewBox=\"0 0 220 250\">" + avatarInner(who) + "</svg>");
    }
    return wrap(parts.join(""), 640, 560, label || planet.name || "Planet");
  }

  var frame = {
    ratio: 640 / 560,
    grid: {
      left: (GRID.x / GRID.vbW) * 100,
      top: (GRID.y / GRID.vbH) * 100,
      width: (GRID.w / GRID.vbW) * 100,
      height: (GRID.h / GRID.vbH) * 100,
      cols: GRID.cols,
      rows: GRID.rows
    }
  };

  function portraitLook(profile, avatars) {
    var c = cat();
    var preset = find(c.presets, profile && profile.portrait);
    if (preset) return preset;
    var who = find(avatars || [], profile && profile.portrait);
    if (who) return who;
    return (c.presets && c.presets[0]) || { skin: "peach", hair: "bob", hairColor: "violet", eyes: "happy", outfit: "dress", outfitColor: "pink", hat: "none", pet: "none" };
  }

  function portraitSvg(profile, avatars) {
    return avatarSvg(portraitLook(profile, avatars), (profile && profile.name) || "Profile");
  }

  root.AUDraw = {
    avatarSvg: avatarSvg,
    avatarInner: avatarInner,
    portraitLook: portraitLook,
    portraitSvg: portraitSvg,
    houseSvg: houseSvg,
    planetSvg: planetSvg,
    surfacePoint: surfacePoint,
    frame: frame,
    starPoints: starPoints,
    INK: INK
  };
})(typeof window !== "undefined" ? window : this);
