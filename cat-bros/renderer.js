/* Super Cat Bros — Lush, joyful HTML5 Canvas 2D renderer.
   Crisp DPR-aware procedural art with world-specific parallax biomes and expressive animations. */
(function (root) {
  "use strict";

  var TILE = 40;
  var ROWS = 15;
  var WORLD_H = ROWS * TILE; // 600 virtual px

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawBackground(ctx, state, viewW, viewH, camX) {
    var pal = state.inBonus
      ? { skyTop: "#24193e", skyBot: "#4a2f78", cloud: "#694ca6", hillFar: "#322257", hillNear: "#452d75", ambient: "sparkle", deco: "yarn" }
      : state.level.palette;

    var sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(1, pal.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    var t = state.time;

    /* Sun / Moon / Rainbow Arc */
    if (!state.inBonus) {
      if (pal.deco === "night" || pal.deco === "rooftop") {
        /* Crescent moon & twinkling stars */
        ctx.fillStyle = "#fff4bd";
        ctx.beginPath();
        ctx.arc(viewW - 140, 82, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.skyTop;
        ctx.beginPath();
        ctx.arc(viewW - 126, 74, 28, 0, Math.PI * 2);
        ctx.fill();
        for (var st = 0; st < 36; st++) {
          var sx = ((st * 197 - camX * 0.08) % (viewW + 40) + (viewW + 40)) % (viewW + 40) - 20;
          var sy = 20 + ((st * 73) % 210);
          var pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * 2 + st));
          ctx.fillStyle = "rgba(255,250,210," + pulse.toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(sx, sy, st % 3 === 0 ? 2.6 : 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pal.deco === "rainbow") {
        var rColors = ["#ff5c8a", "#ff9a1f", "#ffd60a", "#2ec45a", "#2f8cff", "#b14cff"];
        for (var ri = 0; ri < rColors.length; ri++) {
          ctx.strokeStyle = rColors[ri];
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 18;
          ctx.beginPath();
          ctx.arc(viewW * 0.5, viewH * 0.92, 340 - ri * 18, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (pal.deco !== "castle" && pal.deco !== "yarn" && pal.deco !== "cave" && pal.deco !== "glow" && pal.deco !== "ice") {
        /* Warm happy sun */
        var sunX = viewW * 0.82;
        var sunY = 78;
        ctx.fillStyle = "rgba(255, 232, 115, 0.25)";
        ctx.beginPath();
        ctx.arc(sunX, sunY, 56 + Math.sin(t * 2) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffe066";
        ctx.beginPath();
        ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* Soft fluffy clouds */
    if (pal.deco !== "castle" && !state.inBonus) {
      ctx.fillStyle = pal.cloud;
      ctx.globalAlpha = pal.deco === "night" ? 0.38 : 0.86;
      for (var ci = 0; ci < 7; ci++) {
        var cx = ((ci * 230 + 60 - camX * 0.16 + t * 8) % (viewW + 260) + (viewW + 260)) % (viewW + 260) - 130;
        var cy = 58 + (ci % 3) * 44;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx - 24, cy + 4, 24, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + 26, cy + 6, 26, 15, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* Distant parallax hills / dunes / mountains / rooftops / mushrooms */
    var baseLine = WORLD_H - 95;
    drawParallaxLayer(ctx, viewW, baseLine, camX * 0.22, pal.hillFar, pal.deco, false);
    drawParallaxLayer(ctx, viewW, WORLD_H - 55, camX * 0.42, pal.hillNear, pal.deco, true);

    /* Subtle ambient floating particles */
    for (var ai = 0; ai < 18; ai++) {
      var ax = ((ai * 137 - camX * 0.3 + t * (pal.ambient === "snow" ? 18 : 10)) % viewW + viewW) % viewW;
      var ay = pal.ambient === "snow"
        ? ((ai * 83 + t * 42) % WORLD_H)
        : ((ai * 67 + Math.sin(t * 1.4 + ai) * 26) % (WORLD_H - 120)) + 20;
      ctx.fillStyle = pal.ambient === "ember" ? "rgba(255,190,90,0.55)"
        : pal.ambient === "snow" ? "rgba(255,255,255,0.8)"
        : pal.ambient === "sparkle" || pal.ambient === "star" ? "rgba(255,244,170,0.65)"
        : "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.arc(ax, ay, pal.ambient === "snow" ? 3.2 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParallaxLayer(ctx, viewW, baseY, scrollX, color, deco, near) {
    ctx.fillStyle = color;
    var step = near ? 190 : 250;
    var start = -((scrollX % step) + step) % step - step;
    for (var x = start; x < viewW + step; x += step) {
      if (deco === "dunes" || deco === "snow" || deco === "canyon") {
        ctx.beginPath();
        ctx.moveTo(x - 20, WORLD_H);
        ctx.lineTo(x + step * 0.5, baseY - (near ? 90 : 145));
        ctx.lineTo(x + step + 20, WORLD_H);
        ctx.closePath();
        ctx.fill();
        if (deco === "snow") {
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          ctx.beginPath();
          ctx.moveTo(x + step * 0.5, baseY - (near ? 90 : 145));
          ctx.lineTo(x + step * 0.34, baseY - (near ? 50 : 95));
          ctx.lineTo(x + step * 0.66, baseY - (near ? 50 : 95));
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = color;
        }
      } else if (deco === "rooftop" || deco === "castle") {
        var bh = near ? 110 : 165;
        ctx.fillRect(x + 12, baseY - bh, step - 34, WORLD_H);
        if (deco === "castle") {
          ctx.fillRect(x + 12, baseY - bh - 18, 22, 20);
          ctx.fillRect(x + step * 0.42, baseY - bh - 18, 22, 20);
          ctx.fillRect(x + step - 44, baseY - bh - 18, 22, 20);
        } else {
          ctx.fillStyle = "rgba(255,235,140,0.45)";
          ctx.fillRect(x + 34, baseY - bh + 22, 16, 20);
          ctx.fillRect(x + 70, baseY - bh + 52, 16, 20);
          ctx.fillStyle = color;
        }
      } else if (deco === "mushroom") {
        ctx.fillRect(x + step * 0.42, baseY - (near ? 60 : 110), 28, WORLD_H);
        ctx.beginPath();
        ctx.ellipse(x + step * 0.42 + 14, baseY - (near ? 60 : 110), near ? 56 : 74, near ? 28 : 38, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x + step * 0.5, baseY + 60, near ? 130 : 175, Math.PI, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawTile(ctx, state, ch, col, row, bumpOffset) {
    var pal = state.level.palette;
    var x = col * TILE;
    var y = row * TILE - bumpOffset;
    var t = state.time;

    if (ch === "G") {
      ctx.fillStyle = pal.groundDirt;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = pal.groundShade;
      ctx.fillRect(x + 4, y + 22, 12, 8);
      ctx.fillRect(x + 24, y + 28, 10, 8);
      ctx.fillStyle = pal.groundTop;
      ctx.fillRect(x, y, TILE, 13);
      ctx.beginPath();
      ctx.arc(x + 8, y + 13, 6, 0, Math.PI);
      ctx.arc(x + 20, y + 13, 7, 0, Math.PI);
      ctx.arc(x + 32, y + 13, 6, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillRect(x, y, TILE, 4);
    } else if (ch === "D") {
      ctx.fillStyle = pal.groundDirt;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = pal.groundShade;
      ctx.fillRect(x + 6, y + 8, 10, 10);
      ctx.fillRect(x + 22, y + 24, 12, 10);
    } else if (ch === "B") {
      drawRoundedRect(ctx, x + 1, y + 1, TILE - 2, TILE - 2, 5);
      ctx.fillStyle = pal.brick;
      ctx.fill();
      ctx.strokeStyle = pal.brickLine;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 2, y + TILE / 2);
      ctx.lineTo(x + TILE - 2, y + TILE / 2);
      ctx.moveTo(x + TILE / 2, y + 2);
      ctx.lineTo(x + TILE / 2, y + TILE / 2);
      ctx.moveTo(x + TILE * 0.25, y + TILE / 2);
      ctx.lineTo(x + TILE * 0.25, y + TILE - 2);
      ctx.moveTo(x + TILE * 0.75, y + TILE / 2);
      ctx.lineTo(x + TILE * 0.75, y + TILE - 2);
      ctx.stroke();
    } else if (ch === "?" || ch === "P" || ch === "M" || ch === "S" || ch === "1") {
      var glow = 0.5 + 0.5 * Math.sin(t * 5 + col);
      drawRoundedRect(ctx, x + 1, y + 1, TILE - 2, TILE - 2, 7);
      ctx.fillStyle = ch === "S" ? "#ff9ce3" : ch === "1" ? "#70f5a8" : ch === "P" ? "#ffb703" : "#ffd60a";
      ctx.fill();
      ctx.strokeStyle = "#7a4400";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255," + (0.25 + glow * 0.28).toFixed(2) + ")";
      ctx.fillRect(x + 5, y + 5, TILE - 10, 8);
      ctx.fillStyle = "#5c2d00";
      ctx.font = "900 24px 'Trebuchet MS', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var sym = ch === "S" ? "★" : ch === "1" ? "♥" : ch === "P" ? "🐾" : "?";
      ctx.fillText(sym, x + TILE / 2, y + TILE / 2 + 1 + Math.sin(t * 5 + col) * 1.5);
    } else if (ch === "U") {
      drawRoundedRect(ctx, x + 1, y + 1, TILE - 2, TILE - 2, 5);
      ctx.fillStyle = "#8c7a6b";
      ctx.fill();
      ctx.strokeStyle = "#4d4035";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#5e5045";
      ctx.fillRect(x + 7, y + 7, 5, 5);
      ctx.fillRect(x + TILE - 12, y + 7, 5, 5);
      ctx.fillRect(x + 7, y + TILE - 12, 5, 5);
      ctx.fillRect(x + TILE - 12, y + TILE - 12, 5, 5);
    } else if (ch === "X") {
      drawRoundedRect(ctx, x + 1, y + 1, TILE - 2, TILE - 2, 4);
      ctx.fillStyle = pal.stone;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(x + 4, y + 4, TILE - 8, 6);
    } else if (ch === "=") {
      drawRoundedRect(ctx, x, y, TILE, 18, 5);
      ctx.fillStyle = pal.bridge;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.3)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.fillRect(x + 2, y + 3, TILE - 4, 4);
    } else if (ch === "~") {
      /* Bouncy cloud / mushroom trampoline */
      var squish = Math.sin(t * 4 + col) * 1.5;
      ctx.fillStyle = state.level.world === 4 ? "#ff5c8a" : "#ffffff";
      drawRoundedRect(ctx, x - 1, y + 4 + squish, TILE + 2, 22, 12);
      ctx.fill();
      ctx.strokeStyle = state.level.world === 4 ? "#8f1d44" : "#6ea8fe";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = state.level.world === 4 ? "#fff" : "#ff9ce3";
      ctx.beginPath();
      ctx.arc(x + 12, y + 14 + squish, 3.5, 0, Math.PI * 2);
      ctx.arc(x + 28, y + 14 + squish, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (ch === "L" || ch === "R") {
      ctx.fillStyle = pal.pipe;
      ctx.fillRect(x + (ch === "L" ? -2 : 0), y, TILE + 2, TILE);
      ctx.fillStyle = pal.pipeLight;
      ctx.fillRect(x + (ch === "L" ? 5 : 4), y + 4, 10, TILE - 8);
      ctx.fillStyle = pal.pipeDark;
      ctx.fillRect(x + (ch === "L" ? TILE - 6 : TILE - 10), y, ch === "L" ? 6 : 10, TILE);
      ctx.strokeStyle = "#103b1d";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + (ch === "L" ? -2 : 0), y + 1, TILE + 2, TILE - 2);
    } else if (ch === "l" || ch === "r") {
      ctx.fillStyle = pal.pipe;
      ctx.fillRect(x + (ch === "l" ? 2 : 0), y, TILE - 2, TILE);
      ctx.fillStyle = pal.pipeLight;
      ctx.fillRect(x + (ch === "l" ? 8 : 4), y, 9, TILE);
      ctx.fillStyle = pal.pipeDark;
      ctx.fillRect(x + TILE - 10, y, 8, TILE);
    } else if (ch === "H") {
      var wave = Math.sin(t * 4 + col) * 4;
      var hg = ctx.createLinearGradient(0, y, 0, y + TILE);
      hg.addColorStop(0, pal.hazardBot || "#ffd166");
      hg.addColorStop(1, pal.hazardTop || "#ff4d4d");
      ctx.fillStyle = hg;
      ctx.fillRect(x, y + wave * 0.4, TILE + 1, TILE + 8);
    }
  }

  function drawFlagAndCastle(ctx, state) {
    var lv = state.level;
    if (lv.flagX != null && !state.inBonus) {
      var fx = lv.flagX * TILE + TILE / 2;
      var topY = lv.flagTopY * TILE;
      var botY = lv.flagBottomY * TILE + TILE;
      /* Cat Tower Pole */
      ctx.fillStyle = "#ffe66d";
      ctx.fillRect(fx - 4, topY, 8, botY - topY);
      ctx.strokeStyle = "#5c3d00";
      ctx.lineWidth = 2;
      ctx.strokeRect(fx - 4, topY, 8, botY - topY);
      /* Yarn ball topper */
      ctx.fillStyle = "#ff66c4";
      ctx.beginPath();
      ctx.arc(fx, topY - 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#6e1b51";
      ctx.stroke();

      /* Pennant flag */
      var fy = state.phase === "win_slide" || state.phase === "win_walk" || state.phase === "won"
        ? state.flagSlideY
        : topY + 12 + Math.sin(state.time * 4) * 3;
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.moveTo(fx + 4, fy);
      ctx.lineTo(fx + 54, fy + 16);
      ctx.lineTo(fx + 4, fy + 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🐾", fx + 22, fy + 22);
    }

    if (lv.castleX != null && !state.inBonus) {
      var cx = lv.castleX * TILE;
      var cy = 12 * TILE;
      /* Cozy Cat House */
      ctx.fillStyle = "#fff1e6";
      ctx.fillRect(cx, cy - 110, 128, 110);
      ctx.strokeStyle = "#5e3d6b";
      ctx.lineWidth = 3;
      ctx.strokeRect(cx, cy - 110, 128, 110);
      /* Cat-ear roof */
      ctx.fillStyle = lv.palette.badgeColor || "#b14cff";
      ctx.fillStyle = "#ff70a6";
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 110);
      ctx.lineTo(cx + 64, cy - 160);
      ctx.lineTo(cx + 138, cy - 110);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      /* Cat ears on roof */
      ctx.beginPath();
      ctx.moveTo(cx + 16, cy - 125); ctx.lineTo(cx + 26, cy - 165); ctx.lineTo(cx + 46, cy - 138); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 112, cy - 125); ctx.lineTo(cx + 102, cy - 165); ctx.lineTo(cx + 82, cy - 138); ctx.closePath(); ctx.fill(); ctx.stroke();
      /* Arch door */
      ctx.fillStyle = "#4a2545";
      ctx.beginPath();
      ctx.arc(cx + 64, cy - 36, 22, Math.PI, 0);
      ctx.lineTo(cx + 86, cy);
      ctx.lineTo(cx + 42, cy);
      ctx.closePath();
      ctx.fill();

      /* Rescued kitten waiting happily outside the house! */
      drawCatFriend(ctx, cx + 22, cy - 14 - Math.abs(Math.sin(state.time * 6)) * (state.catRescuedNow ? 18 : 5), lv.rescueCat, state.time);
    }

    /* Boss castle Axe/Drop button + trapped cat friend */
    if (state.axe && !state.axe.pressed && !state.inBonus) {
      var ax = state.axe.x * TILE + TILE / 2;
      var ay = state.axe.y * TILE + TILE / 2 + Math.sin(state.time * 6) * 4;
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.arc(ax, ay, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "900 18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⬇", ax, ay + 1);
    }

    if (state.rescueX != null && !state.inBonus) {
      var hop = state.catRescuedNow ? Math.abs(Math.sin(state.time * 7)) * 20 : 0;
      drawCatFriend(ctx, state.rescueX, state.rescueY - hop, lv.rescueCat, state.time);
      if (!state.catRescuedNow) {
        /* Friendly bubble shield cage until bridge drops! */
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(state.rescueX, state.rescueY + 6, 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawBonusPipeHint(ctx, state) {
    if (!state.bonusRoom || state.inBonus || state.bonusRoom.entered) return;
    var bx = (state.bonusRoom.entryPipeX + 1) * TILE;
    var by = state.bonusRoom.entryPipeY * TILE - 18 + Math.sin(state.time * 5) * 6;
    ctx.fillStyle = "#ffe66d";
    ctx.font = "900 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⬇", bx, by);
  }

  function drawCatFriend(ctx, cx, cy, friend, t) {
    ctx.save();
    ctx.translate(cx, cy);
    var color = (friend && friend.color) || "#ff9a4a";
    var accent = (friend && friend.accent) || "#fff";
    var isQueen = !!(friend && friend.queen);

    if (isQueen) {
      ctx.fillStyle = "rgba(255, 214, 10, 0.32)";
      ctx.beginPath();
      ctx.arc(0, 6, 34 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    /* Body */
    ctx.fillStyle = color;
    ctx.strokeStyle = "#3a1d5c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    /* Head */
    ctx.beginPath();
    ctx.arc(0, -4, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    /* Ears */
    ctx.beginPath();
    ctx.moveTo(-11, -11); ctx.lineTo(-13, -24); ctx.lineTo(-2, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(11, -11); ctx.lineTo(13, -24); ctx.lineTo(2, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    /* Face */
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, 14, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b193d";
    ctx.beginPath();
    ctx.arc(-5, -5, 2.3, 0, Math.PI * 2);
    ctx.arc(5, -5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff7aa2";
    ctx.beginPath();
    ctx.arc(0, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (isQueen) {
      /* Golden crown */
      ctx.fillStyle = "#ffd60a";
      ctx.beginPath();
      ctx.moveTo(-10, -16); ctx.lineTo(-7, -28); ctx.lineTo(0, -21); ctx.lineTo(7, -28); ctx.lineTo(10, -16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeroCat(ctx, state) {
    var p = state.player;
    if (p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0 && state.phase === "playing") {
      return;
    }
    var cx = p.x + p.w / 2;
    var bottom = p.y + p.h;
    var scale = p.power === "small" ? 1 : 1.38;
    var rainbow = p.starTimer > 0;
    var yarn = p.power === "yarn";

    ctx.save();
    ctx.translate(cx, bottom);
    ctx.scale(p.facing * scale, scale);

    /* Ground shadow */
    if (p.onGround) {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    var p2Hero = state.heroId === 1;
    var bodyColor = rainbow
      ? "hsl(" + ((state.time * 420) % 360) + ", 90%, 66%)"
      : yarn ? "#fff3f8" : (p2Hero ? "#8ec8ff" : "#ff9f43");

    /* Fluffy tail */
    var tailWag = Math.sin(state.time * 9 + p.anim) * 0.35;
    ctx.save();
    ctx.translate(-9, -12);
    ctx.rotate(-0.6 + tailWag);
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = "#3a1d5c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-7, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    /* Super/Yarn hero cape */
    if (p.power !== "small") {
      ctx.fillStyle = yarn ? "#ff4d94" : "#8a3ffc";
      ctx.beginPath();
      ctx.moveTo(-6, -20);
      ctx.lineTo(-18 - Math.sin(state.time * 12) * 3, -4);
      ctx.lineTo(-4, -8);
      ctx.closePath();
      ctx.fill();
    }

    /* Running legs */
    var stride = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(p.anim * 1.4) * 5 : (p.onGround ? 0 : 4);
    ctx.fillStyle = "#fff8ee";
    ctx.strokeStyle = "#3a1d5c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-5 + stride, -3, 5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(5 - stride, -3, 5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    /* Body */
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -11, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    /* Tummy patch */
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.ellipse(3, -10, 6, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Head */
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(1, -22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* Ears */
    ctx.beginPath();
    ctx.moveTo(-8, -28); ctx.lineTo(-10, -39); ctx.lineTo(-1, -31); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -31); ctx.lineTo(10, -39); ctx.lineTo(11, -27); ctx.closePath(); ctx.fill(); ctx.stroke();
    /* Pink inner ears */
    ctx.fillStyle = "#ff99c8";
    ctx.beginPath();
    ctx.moveTo(-7, -30); ctx.lineTo(-8, -36); ctx.lineTo(-3, -31); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -31); ctx.lineTo(9, -36); ctx.lineTo(9, -29); ctx.closePath(); ctx.fill();

    /* Yarn Bow/Hat or Red Adventure Cap! */
    ctx.fillStyle = yarn ? "#ff4d94" : (p2Hero ? "#6d5cff" : "#ff4d4d");
    ctx.beginPath();
    ctx.ellipse(1, -30, 9.5, 4.5, -0.1, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-3, -31, 14, 3);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(2, -31.5, 3, 0, Math.PI * 2);
    ctx.fill();

    /* Expressive eye & whiskers */
    ctx.fillStyle = "#2b193d";
    ctx.beginPath();
    ctx.ellipse(6, -22, 2.4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(6.8, -23.2, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff7aa2";
    ctx.beginPath();
    ctx.arc(10, -19, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a1d5c";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, -18); ctx.lineTo(14, -19);
    ctx.moveTo(9, -16.5); ctx.lineTo(14, -16);
    ctx.stroke();

    ctx.restore();
  }

  function drawEnemy(ctx, e, t) {
    if (!e.alive) return;
    ctx.save();
    var cx = e.x + e.w / 2;
    var bottom = e.y + e.h;

    if (e.kind === "plant") {
      if (e.plantOffset <= 2) { ctx.restore(); return; }
      ctx.translate(e.x, e.y + e.h);
      /* Stem */
      ctx.fillStyle = "#2ec45a";
      ctx.strokeStyle = "#165229";
      ctx.lineWidth = 2;
      ctx.fillRect(-5, -e.plantOffset + 12, 10, e.plantOffset);
      ctx.strokeRect(-5, -e.plantOffset + 12, 10, e.plantOffset);
      /* Yarn bud head */
      ctx.fillStyle = "#ff4d94";
      ctx.beginPath();
      ctx.arc(0, -e.plantOffset + 12, 14, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(-5, -e.plantOffset + 9, 3, 0, Math.PI * 2);
      ctx.arc(5, -e.plantOffset + 15, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.translate(cx, bottom);
    if (e.squished > 0) ctx.scale(1.25, 0.38);

    ctx.strokeStyle = "#3a1d5c";
    ctx.lineWidth = 2.2;

    if (e.kind === "mouse") {
      ctx.scale(e.facing, 1);
      ctx.fillStyle = "#a2a8c2";
      ctx.beginPath(); ctx.ellipse(0, -11, 14, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      /* Ears */
      ctx.beginPath(); ctx.arc(-4, -20, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffb3c6";
      ctx.beginPath(); ctx.arc(-4, -20, 3.2, 0, Math.PI * 2); ctx.fill();
      /* Eye & nose */
      ctx.fillStyle = "#222";
      ctx.beginPath(); ctx.arc(7, -12, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff7aa2";
      ctx.beginPath(); ctx.arc(14, -10, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (e.kind === "roomba") {
      ctx.fillStyle = "#5a4cff";
      drawRoundedRect(ctx, -16, -16, 32, 16, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd60a";
      ctx.beginPath(); ctx.arc(0, -8, 4 + Math.sin(t * 10) * 0.6, 0, Math.PI * 2); ctx.fill();
      /* Silly eyebrows */
      ctx.fillStyle = "#fff";
      ctx.fillRect(-10, -13, 6, 3);
      ctx.fillRect(4, -13, 6, 3);
    } else if (e.kind === "turtle") {
      if (e.shell) {
        ctx.fillStyle = "#2ec45a";
        drawRoundedRect(ctx, -14, -20, 28, 20, 10);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffd60a";
        ctx.fillRect(-12, -8, 24, 5);
      } else {
        ctx.scale(e.facing, 1);
        /* Feet */
        ctx.fillStyle = "#ffe0b2";
        ctx.beginPath(); ctx.ellipse(-7, -5, 5, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(4, -5, 5, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        /* Shell */
        ctx.fillStyle = "#2ec45a";
        ctx.beginPath(); ctx.ellipse(-2, -13, 14, 11, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffd60a";
        ctx.fillRect(-15, -13, 26, 4);
        /* Head */
        ctx.fillStyle = "#9ae6b4";
        ctx.beginPath(); ctx.arc(11, -18, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#222";
        ctx.beginPath(); ctx.arc(13.5, -19.5, 2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (e.kind === "spider") {
      ctx.fillStyle = "#e64980";
      ctx.beginPath(); ctx.arc(0, -13, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-4, -15, 3.6, 0, Math.PI * 2); ctx.arc(4, -15, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#222";
      ctx.beginPath(); ctx.arc(-3, -15, 1.7, 0, Math.PI * 2); ctx.arc(5, -15, 1.7, 0, Math.PI * 2); ctx.fill();
      /* Bouncy legs */
      ctx.beginPath();
      ctx.moveTo(-10, -6); ctx.lineTo(-16, 0);
      ctx.moveTo(10, -6); ctx.lineTo(16, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBoss(ctx, b, t) {
    if (!b || (!b.alive && !b.falling)) return;
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    if (b.falling) ctx.rotate(t * 9);
    var flash = b.hitFlash > 0 && Math.floor(t * 25) % 2 === 0;
    ctx.strokeStyle = "#2b193d";
    ctx.lineWidth = 3;

    if (b.kind === "vacuum" || b.kind === "king") {
      ctx.fillStyle = flash ? "#fff" : (b.kind === "king" ? "#7b2cbf" : "#495057");
      drawRoundedRect(ctx, -b.w / 2, -b.h / 2 + 8, b.w, b.h - 8, 16);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      /* Googly grumpy eyes */
      ctx.fillStyle = "#fff";
      ctx.fillRect(-16, -12, 11, 8);
      ctx.fillRect(5, -12, 11, 8);
      ctx.fillStyle = "#111";
      ctx.fillRect(-14, -10, 5, 5);
      ctx.fillRect(7, -10, 5, 5);
      if (b.kind === "king") {
        ctx.fillStyle = "#ffd60a";
        ctx.beginPath();
        ctx.moveTo(-16, -b.h / 2 + 10); ctx.lineTo(-12, -b.h / 2 - 12); ctx.lineTo(0, -b.h / 2 - 2);
        ctx.lineTo(12, -b.h / 2 - 12); ctx.lineTo(16, -b.h / 2 + 10);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else {
      /* Grumpy Hound */
      ctx.fillStyle = flash ? "#fff" : "#b0724c";
      ctx.beginPath(); ctx.ellipse(0, 4, b.w / 2, b.h / 2 - 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      /* Floppy ears */
      ctx.fillStyle = "#704229";
      ctx.beginPath(); ctx.ellipse(-b.w / 2 + 4, -8, 9, 16, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(b.w / 2 - 4, -8, 9, 16, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      /* Eyes & snout */
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-9, -6, 6, 0, Math.PI * 2); ctx.arc(9, -6, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#111";
      ctx.beginPath(); ctx.arc(-10, -6, 2.8, 0, Math.PI * 2); ctx.arc(8, -6, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2b193d";
      ctx.beginPath(); ctx.ellipse(0, 6, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }

    /* HP dots above boss */
    if (!b.falling) {
      for (var i = 0; i < b.maxHp; i++) {
        ctx.fillStyle = i < b.hp ? "#ff4d6d" : "rgba(255,255,255,0.35)";
        ctx.beginPath();
        ctx.arc((i - (b.maxHp - 1) / 2) * 14, -b.h / 2 - 20, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTreat(ctx, tr, t) {
    if (tr.collected) return;
    var bob = Math.sin(t * 4.5 + tr.phase) * 4;
    ctx.save();
    ctx.translate(tr.x, tr.y + bob);
    /* Cute golden fish treat! */
    ctx.fillStyle = "#ffd60a";
    ctx.strokeStyle = "#8a4f00";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7, 0); ctx.lineTo(13, -6); ctx.lineTo(13, 6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#5c3300";
    ctx.beginPath(); ctx.arc(-6, -1, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath(); ctx.ellipse(-3, -3, 3.5, 1.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCollectibleKitten(ctx, k, t) {
    if (k.found) return;
    var bob = Math.sin(t * 5 + k.phase) * 5;
    drawCatFriend(ctx, k.x, k.y - 6 + bob, { color: "#ff9ce3", accent: "#fff" }, t);
    ctx.fillStyle = "#ff4d94";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("♥", k.x, k.y - 34 + bob);
  }

  function drawItem(ctx, it, t) {
    if (!it.alive) return;
    var cx = it.x + it.w / 2;
    var cy = it.y + it.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "#3a1d5c";
    ctx.lineWidth = 2.2;
    if (it.kind === "catnip") {
      ctx.fillStyle = "#ff5c8a";
      ctx.beginPath(); ctx.arc(0, -2, 12, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-5, -7, 3, 0, Math.PI * 2); ctx.arc(5, -7, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe6c9";
      drawRoundedRect(ctx, -7, -2, 14, 13, 4); ctx.fill(); ctx.stroke();
    } else if (it.kind === "yarn") {
      ctx.fillStyle = "#ff66c4";
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(-2, -2, 7, 0.2, 2.3); ctx.stroke();
    } else if (it.kind === "star") {
      ctx.rotate(t * 4);
      ctx.fillStyle = "hsl(" + ((t * 320) % 360) + ",95%,62%)";
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var r = i % 2 === 0 ? 14 : 6;
        var a = (Math.PI * i) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = "#70f5a8";
      ctx.beginPath(); ctx.ellipse(-2, 0, 11, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1a5233";
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("1+", -2, 1);
    }
    ctx.restore();
  }

  function render(ctx, state, cssW, cssH) {
    /* On narrow portrait phones, zoom out slightly so players see ahead cleanly,
       filling the sky margin above with the world's sky top color.
       Overlay thumb pads reserve a bottom band so the ground stays visible. */
    var bottomPad = Math.max(0, Number(state.viewBottomPad) || 0);
    var usableH = Math.max(180, cssH - bottomPad);
    var heightScale = usableH / WORLD_H;
    var widthScale = cssW / 560;
    var scale = Math.max(0.55, Math.min(heightScale, Math.max(0.68, widthScale)));
    var viewW = cssW / scale;
    var viewH = usableH / scale;
    var offsetY = Math.max(0, viewH - WORLD_H);
    var grid = state.inBonus && state.bonusRoom ? state.bonusRoom.grid : state.grid;
    var worldW = grid[0].length * TILE;
    var camX = Math.max(0, Math.min(Math.max(0, worldW - viewW), state.cameraX));

    var pal = state.inBonus
      ? { skyTop: "#24193e", skyBot: "#4a2f78" }
      : state.level.palette;
    ctx.fillStyle = pal.skyTop;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(0, offsetY);

    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
    }

    drawBackground(ctx, state, viewW, WORLD_H, camX);

    ctx.save();
    ctx.translate(-camX, 0);

    var bumpMap = {};
    for (var b = 0; b < state.bumpedBlocks.length; b++) {
      var bb = state.bumpedBlocks[b];
      if (!!bb.inBonus === !!state.inBonus) {
        bumpMap[bb.col + "," + bb.row] = Math.sin((bb.timer / 0.16) * Math.PI) * 9;
      }
    }

    /* Plants sit behind pipes */
    if (!state.inBonus) {
      for (var pe = 0; pe < state.enemies.length; pe++) {
        if (state.enemies[pe].kind === "plant") drawEnemy(ctx, state.enemies[pe], state.time);
      }
    }

    /* Visible tiles only */
    var c0 = Math.max(0, Math.floor(camX / TILE) - 1);
    var c1 = Math.min(grid[0].length - 1, Math.ceil((camX + viewW) / TILE) + 1);
    for (var r = 0; r < grid.length; r++) {
      for (var c = c0; c <= c1; c++) {
        var ch = grid[r][c];
        if (ch !== "." && ch !== "C" && ch !== "A" && ch !== "Q") {
          drawTile(ctx, state, ch, c, r, bumpMap[c + "," + r] || 0);
        }
      }
    }

    /* Moving platforms */
    if (!state.inBonus) {
      for (var m = 0; m < state.movingPlatforms.length; m++) {
        var mp = state.movingPlatforms[m];
        drawRoundedRect(ctx, mp.x, mp.y, mp.w, mp.h, 8);
        ctx.fillStyle = "#ffe066";
        ctx.fill();
        ctx.strokeStyle = "#7a4d00";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      /* Checkpoint bells */
      for (var cp = 0; cp < state.checkpoints.length; cp++) {
        var chk = state.checkpoints[cp];
        ctx.fillStyle = "#5e4580";
        ctx.fillRect(chk.x - 3, chk.y - 34, 6, 74);
        ctx.fillStyle = chk.active ? "#ff66c4" : "#adb5bd";
        ctx.beginPath();
        ctx.arc(chk.x, chk.y - 34, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    drawFlagAndCastle(ctx, state);
    drawBonusPipeHint(ctx, state);

    /* Treats & Kittens */
    var trList = state.inBonus && state.bonusRoom ? state.bonusRoom.treats : state.treatsList;
    for (var ti = 0; ti < trList.length; ti++) {
      if (trList[ti].x > camX - 40 && trList[ti].x < camX + viewW + 40) {
        drawTreat(ctx, trList[ti], state.time);
      }
    }
    var kList = state.inBonus && state.bonusRoom ? state.bonusRoom.kittens : state.kittensList;
    for (var ki = 0; ki < kList.length; ki++) {
      drawCollectibleKitten(ctx, kList[ki], state.time);
    }

    /* Power-up items */
    for (var ii = 0; ii < state.items.length; ii++) drawItem(ctx, state.items[ii], state.time);

    /* Enemies */
    if (!state.inBonus) {
      for (var ei = 0; ei < state.enemies.length; ei++) {
        if (state.enemies[ei].kind !== "plant") drawEnemy(ctx, state.enemies[ei], state.time);
      }
      if (state.boss) drawBoss(ctx, state.boss, state.time);
    }

    /* Hero Cat */
    drawHeroCat(ctx, state);

    /* Projectiles */
    for (var pi = 0; pi < state.projectiles.length; pi++) {
      var pr = state.projectiles[pi];
      ctx.save();
      ctx.translate(pr.x + pr.w / 2, pr.y + pr.h / 2);
      ctx.rotate(pr.rot || 0);
      if (pr.kind === "yarn") {
        ctx.fillStyle = "#ff66c4";
        ctx.strokeStyle = "#6e1b51";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#fff";
        ctx.beginPath(); ctx.moveTo(-5, -3); ctx.lineTo(5, 3); ctx.stroke();
      } else {
        ctx.fillStyle = "#d9d4e3";
        ctx.strokeStyle = "#4d4066";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    /* Particles */
    for (var pti = 0; pti < state.particles.length; pti++) {
      var pt = state.particles[pti];
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.shape === "rect") {
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size * 0.7);
      } else {
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size / 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    /* Floating score popups */
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var po = 0; po < state.popups.length; po++) {
      var pop = state.popups[po];
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 18px 'Trebuchet MS', system-ui, sans-serif";
      ctx.strokeStyle = "#3a1d5c";
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
    ctx.restore();
  }

  root.CatBrosRenderer = {
    render: render
  };
})(typeof window !== "undefined" ? window : globalThis);
