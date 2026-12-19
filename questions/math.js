/* Procedural math, levels 1–10. Covers mental math, addition/subtraction
   (within 5, 10, 20, 50, 100, 500), regrouping, missing addends, word problems,
   skip counting, place value, time, money, patterns, shapes, perimeter,
   fractions, equal groups, multiplication, and division.
   Every item stores a `spec` so validate.js recomputes the exact answer. No DOM. */
(function (root) {
  var shuffle = root.QShuffle;
  if (!shuffle && typeof require === "function") shuffle = require("./shuffle.js");

  var NAMES = ["Miriam", "Noa", "Rafi", "Maya", "Ben", "Ada", "Leo", "Talia", "Eli", "Sarah", "Daniel", "Hannah", "Avi", "Yael", "Sam"];
  var ITEMS = ["stickers", "apples", "shells", "books", "pencils", "berries", "marbles", "buttons", "flowers", "blocks", "stars", "cookies"];
  var SHAPES = [
    { name: "triangle", sides: 3 },
    { name: "square", sides: 4 },
    { name: "rectangle", sides: 4 },
    { name: "pentagon", sides: 5 },
    { name: "hexagon", sides: 6 },
    { name: "octagon", sides: 8 }
  ];

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function pickOne(rng, list) {
    return list[randInt(rng, 0, list.length - 1)];
  }

  function singular(word) {
    if (word.slice(-3) === "ies") return word.slice(0, -3) + "y";
    if (word.slice(-1) === "s") return word.slice(0, -1);
    return word;
  }

  function solve(spec) {
    if (!spec) return null;
    if (spec.op === "add") return spec.a + spec.b;
    if (spec.op === "sub") return spec.a - spec.b;
    if (spec.op === "missing") return spec.sum - spec.a;
    if (spec.op === "missing_sub") return spec.a - spec.diff;
    if (spec.op === "missing_mul") return spec.prod / spec.a;
    if (spec.op === "chain") return spec.a + spec.b - spec.c;
    if (spec.op === "mul") return spec.a * spec.b;
    if (spec.op === "div") return spec.a / spec.b;
    if (spec.op === "muladd") return spec.a * spec.b + spec.c;
    if (spec.op === "mulsub") return spec.a * spec.b - spec.c;
    if (spec.op === "seq") return spec.start + spec.step * spec.index;
    if (spec.op === "place") return spec.hundreds * 100 + spec.tens * 10 + spec.ones;
    if (spec.op === "digit_val") return spec.digit * spec.mult;
    if (spec.op === "coins") return spec.q * 25 + spec.d * 10 + spec.n * 5 + spec.p;
    if (spec.op === "change") return spec.paid - spec.cost;
    if (spec.op === "const") return spec.val;
    if (spec.op === "perim_rect") return 2 * (spec.w + spec.h);
    if (spec.op === "perim_sq") return 4 * spec.s;
    if (spec.op === "frac_of") return spec.total / spec.denom;
    if (spec.op === "mins_after") return spec.start + spec.add;
    if (spec.op === "elapsed") return spec.end - spec.start;
    if (spec.op === "double") return spec.a * 2;
    if (spec.op === "near_double") return spec.a * 2 + spec.delta;
    return null;
  }

  function formatUnit(n, unit) {
    if (!unit) return String(n);
    if (unit === "¢") return n + "¢";
    if (unit === ":") return n;
    return String(n);
  }

  function choicesFor(rng, answer, unit) {
    var used = {};
    var ansStr = formatUnit(answer, unit);
    var list = [ansStr];
    used[ansStr] = true;
    var span = Math.max(3, Math.round(Math.abs(answer) * 0.2) + 2);
    if (unit === "¢" && answer >= 20) span = Math.max(10, Math.round(answer * 0.25));
    var tries = 0;
    while (list.length < 4 && tries < 60) {
      tries += 1;
      var delta = 1 + Math.floor(rng() * span);
      if (unit === "¢" && rng() < 0.5 && span >= 10) delta = pickOne(rng, [5, 10, 15, 25]);
      if (rng() < 0.5) delta = -delta;
      var n = answer + delta;
      if (n < 0) continue;
      var text = formatUnit(n, unit);
      if (used[text]) continue;
      used[text] = true;
      list.push(text);
    }
    var step = unit === "¢" ? 5 : 1;
    while (list.length < 4) {
      var extra = formatUnit(answer + step, unit);
      if (!used[extra]) {
        used[extra] = true;
        list.push(extra);
      }
      step += unit === "¢" ? 5 : 1;
    }
    return list;
  }

  function wordAdd(rng, a, b, topic) {
    var name = pickOne(rng, NAMES);
    var item = pickOne(rng, ITEMS);
    var sum = a + b;
    var itemA = a === 1 ? singular(item) : item;
    var itemSum = sum === 1 ? singular(item) : item;
    var templates = [
      name + " has " + a + " " + itemA + " and finds " + b + " more. How many " + itemSum + " in all?",
      name + " put " + a + " " + itemA + " in a bag, then added " + b + " more. How many " + itemSum + " are in the bag?",
      "There are " + a + " " + itemA + " on the table. " + name + " brings " + b + " more. How many " + itemSum + " now?"
    ];
    return {
      spec: { op: "add", a: a, b: b },
      prompt: pickOne(rng, templates),
      explain: a + " plus " + b + " is " + sum + ".",
      topic: topic || "word-problem"
    };
  }

  function wordSub(rng, a, b, topic) {
    var name = pickOne(rng, NAMES);
    var item = pickOne(rng, ITEMS);
    var diff = a - b;
    var itemA = a === 1 ? singular(item) : item;
    var itemB = b === 1 ? singular(item) : item;
    var templates = [
      name + " has " + a + " " + itemA + " and gives away " + b + ". How many are left?",
      "There are " + a + " " + itemA + " in a basket. " + name + " takes " + b + " " + itemB + " out. How many stay?",
      name + " started with " + a + " " + itemA + " and used " + b + ". How many are left?"
    ];
    return {
      spec: { op: "sub", a: a, b: b },
      prompt: pickOne(rng, templates),
      explain: a + " minus " + b + " is " + diff + ".",
      topic: topic || "word-problem"
    };
  }

  function coinParts(q, d, n, p) {
    var parts = [];
    if (q) parts.push(q + " " + (q === 1 ? "quarter" : "quarters"));
    if (d) parts.push(d + " " + (d === 1 ? "dime" : "dimes"));
    if (n) parts.push(n + " " + (n === 1 ? "nickel" : "nickels"));
    if (p) parts.push(p + " " + (p === 1 ? "penny" : "pennies"));
    return parts.join(", ");
  }

  function coinExplain(q, d, n, p) {
    var pieces = [];
    if (q) pieces.push(q * 25 + "¢");
    if (d) pieces.push(d * 10 + "¢");
    if (n) pieces.push(n * 5 + "¢");
    if (p) pieces.push(p + "¢");
    var total = q * 25 + d * 10 + n * 5 + p;
    return pieces.join(" + ") + " = " + total + "¢.";
  }

  function skipPrompt(rng, start, step, countBefore) {
    var nums = [];
    var i;
    for (i = 0; i < countBefore; i++) nums.push(start + step * i);
    var ans = start + step * countBefore;
    return {
      spec: { op: "seq", start: start, step: step, index: countBefore },
      prompt: "What comes next? " + nums.join(", ") + ", __",
      explain: "The pattern counts up by " + step + ". " + nums[nums.length - 1] + " + " + step + " = " + ans + ".",
      topic: "skip-counting"
    };
  }

  function specFor(level, rng) {
    var a;
    var b;
    var c;
    var r = rng();

    if (level === 1) {
      if (r < 0.65) {
        a = randInt(rng, 0, 5);
        b = randInt(rng, 0, 5 - a);
        return {
          spec: { op: "add", a: a, b: b },
          prompt: a + " + " + b,
          explain: a + " plus " + b + " is " + (a + b) + ".",
          topic: "addition"
        };
      }
      a = randInt(rng, 1, 4);
      b = randInt(rng, 1, 5 - a);
      return wordAdd(rng, a, b, "word-problem");
    }

    if (level === 2) {
      if (r < 0.5) {
        a = randInt(rng, 1, 6);
        b = randInt(rng, 0, a);
        return {
          spec: { op: "sub", a: a, b: b },
          prompt: a + " − " + b,
          explain: a + " minus " + b + " is " + (a - b) + ".",
          topic: "subtraction"
        };
      }
      if (r < 0.78) {
        a = randInt(rng, 2, 6);
        b = randInt(rng, 1, a - 1);
        return wordSub(rng, a, b, "word-problem");
      }
      var sh = pickOne(rng, SHAPES.slice(0, 4));
      return {
        spec: { op: "const", val: sh.sides },
        prompt: "How many sides does a " + sh.name + " have?",
        explain: "A " + sh.name + " has " + sh.sides + " sides.",
        topic: "shapes"
      };
    }

    if (level === 3) {
      if (r < 0.45) {
        a = randInt(rng, 1, 9);
        b = randInt(rng, 1, 10 - a);
        return {
          spec: { op: "add", a: a, b: b },
          prompt: a + " + " + b,
          explain: a + " plus " + b + " is " + (a + b) + ".",
          topic: "addition"
        };
      }
      if (r < 0.65) {
        a = randInt(rng, 1, 9);
        return {
          spec: { op: "missing", a: a, sum: 10 },
          prompt: "Make 10! " + a + " + __ = 10",
          explain: a + " and " + (10 - a) + " make 10.",
          topic: "missing-addend"
        };
      }
      if (r < 0.85) {
        var step3 = pickOne(rng, [2, 10]);
        var mult3 = step3 === 2 ? randInt(rng, 1, 6) : randInt(rng, 1, 5);
        return skipPrompt(rng, step3 * mult3, step3, 3);
      }
      a = randInt(rng, 2, 7);
      b = randInt(rng, 1, 10 - a);
      return wordAdd(rng, a, b, "word-problem");
    }

    if (level === 4) {
      if (r < 0.36) {
        a = randInt(rng, 2, 12);
        b = randInt(rng, 1, a);
        return {
          spec: { op: "sub", a: a, b: b },
          prompt: a + " − " + b,
          explain: a + " minus " + b + " is " + (a - b) + ".",
          topic: "subtraction"
        };
      }
      if (r < 0.56) {
        var step4 = pickOne(rng, [2, 5, 10]);
        var start4 = step4 * randInt(rng, 1, 6);
        return skipPrompt(rng, start4, step4, 4);
      }
      if (r < 0.74) {
        var d4 = randInt(rng, 0, 2);
        var n4 = randInt(rng, 0, 2);
        var p4 = randInt(rng, 1, 4);
        if (!d4 && !n4) d4 = 1;
        return {
          spec: { op: "coins", q: 0, d: d4, n: n4, p: p4 },
          prompt: "How many cents is " + coinParts(0, d4, n4, p4) + "?",
          explain: coinExplain(0, d4, n4, p4),
          unit: "¢",
          topic: "money"
        };
      }
      if (r < 0.88) {
        var sh4 = pickOne(rng, SHAPES);
        return {
          spec: { op: "const", val: sh4.sides },
          prompt: "How many corners does a " + sh4.name + " have?",
          explain: "A " + sh4.name + " has " + sh4.sides + " sides and " + sh4.sides + " corners.",
          topic: "shapes"
        };
      }
      a = randInt(rng, 5, 12);
      b = randInt(rng, 2, a - 1);
      return wordSub(rng, a, b, "word-problem");
    }

    if (level === 5) {
      if (r < 0.25) {
        a = randInt(rng, 6, 12);
        b = randInt(rng, 3, 9);
        return {
          spec: { op: "add", a: a, b: b },
          prompt: a + " + " + b,
          explain: a + " plus " + b + " is " + (a + b) + ".",
          topic: "addition"
        };
      }
      if (r < 0.45) {
        a = randInt(rng, 11, 20);
        b = randInt(rng, 2, 9);
        return {
          spec: { op: "sub", a: a, b: b },
          prompt: a + " − " + b,
          explain: a + " minus " + b + " is " + (a - b) + ".",
          topic: "subtraction"
        };
      }
      if (r < 0.6) {
        a = randInt(rng, 3, 12);
        var delta = pickOne(rng, [0, 1]);
        if (delta === 0) {
          return {
            spec: { op: "double", a: a },
            prompt: "Double " + a + ": " + a + " + " + a,
            explain: "Double " + a + " is " + (a * 2) + ".",
            topic: "mental-math"
          };
        }
        return {
          spec: { op: "near_double", a: a, delta: 1 },
          prompt: "Near double: " + a + " + " + (a + 1),
          explain: a + " + " + a + " = " + (a * 2) + ", plus 1 is " + (a * 2 + 1) + ".",
          topic: "mental-math"
        };
      }
      if (r < 0.78) {
        var tens5 = randInt(rng, 1, 9);
        var ones5 = randInt(rng, 0, 9);
        return {
          spec: { op: "place", hundreds: 0, tens: tens5, ones: ones5 },
          prompt: "What number has " + tens5 + " " + (tens5 === 1 ? "ten" : "tens") + " and " + ones5 + " " + (ones5 === 1 ? "one" : "ones") + "?",
          explain: tens5 + " tens is " + (tens5 * 10) + ", plus " + ones5 + " is " + (tens5 * 10 + ones5) + ".",
          topic: "place-value"
        };
      }
      if (r < 0.9) {
        a = randInt(rng, 4, 10);
        b = randInt(rng, 3, 10);
        return {
          spec: { op: "missing", a: a, sum: a + b },
          prompt: a + " + __ = " + (a + b),
          explain: (a + b) + " minus " + a + " is " + b + ".",
          topic: "missing-addend"
        };
      }
      a = randInt(rng, 7, 14);
      b = randInt(rng, 5, 9);
      return wordAdd(rng, a, b, "word-problem");
    }

    if (level === 6) {
      if (r < 0.2) {
        a = randInt(rng, 2, 11);
        b = randInt(rng, 3, 11);
        return {
          spec: { op: "missing", a: a, sum: a + b },
          prompt: a + " + __ = " + (a + b),
          explain: (a + b) + " minus " + a + " is " + b + ".",
          topic: "missing-addend"
        };
      }
      if (r < 0.42) {
        var aT6 = randInt(rng, 1, 4);
        var aO6 = randInt(rng, 0, 5);
        var bT6 = randInt(rng, 1, 4);
        var bO6 = randInt(rng, 0, 9 - aO6);
        a = aT6 * 10 + aO6;
        b = bT6 * 10 + bO6;
        return {
          spec: { op: "add", a: a, b: b },
          prompt: a + " + " + b,
          explain: "Add tens and ones: " + a + " + " + b + " = " + (a + b) + ".",
          topic: "addition"
        };
      }
      if (r < 0.6) {
        var step6 = pickOne(rng, [2, 3, 5, 10]);
        var start6 = step6 * randInt(rng, 2, 12);
        return skipPrompt(rng, start6, step6, 4);
      }
      if (r < 0.78) {
        var q6 = randInt(rng, 1, 2);
        var d6 = randInt(rng, 0, 3);
        var n6 = randInt(rng, 0, 2);
        var p6 = randInt(rng, 0, 4);
        return {
          spec: { op: "coins", q: q6, d: d6, n: n6, p: p6 },
          prompt: "How many cents is " + coinParts(q6, d6, n6, p6) + "?",
          explain: coinExplain(q6, d6, n6, p6),
          unit: "¢",
          topic: "money"
        };
      }
      if (r < 0.9) {
        var minsAdd = pickOne(rng, [15, 20, 30, 45]);
        var startM = pickOne(rng, [0, 10, 15, 30]);
        return {
          spec: { op: "mins_after", start: startM, add: minsAdd },
          prompt: "A game starts at 3:" + (startM < 10 ? "0" : "") + startM + ". It lasts " + minsAdd + " minutes. How many minutes past 3:00 does it end?",
          explain: startM + " + " + minsAdd + " = " + (startM + minsAdd) + " minutes past 3:00.",
          topic: "time"
        };
      }
      a = randInt(rng, 15, 45);
      b = randInt(rng, 4, 15);
      return wordSub(rng, a, b, "word-problem");
    }

    if (level === 7) {
      if (r < 0.22) {
        a = randInt(rng, 6, 18);
        b = randInt(rng, 4, 14);
        c = randInt(rng, 2, Math.min(10, a + b - 1));
        return {
          spec: { op: "chain", a: a, b: b, c: c },
          prompt: a + " + " + b + " − " + c,
          explain: a + " + " + b + " = " + (a + b) + ", then minus " + c + " is " + (a + b - c) + ".",
          topic: "mental-math"
        };
      }
      if (r < 0.42) {
        var aO7 = randInt(rng, 4, 9);
        var bO7 = randInt(rng, 10 - aO7, 9);
        a = randInt(rng, 1, 5) * 10 + aO7;
        b = randInt(rng, 1, 3) * 10 + bO7;
        return {
          spec: { op: "add", a: a, b: b },
          prompt: a + " + " + b,
          explain: "Regroup the ones: " + a + " + " + b + " = " + (a + b) + ".",
          topic: "regrouping"
        };
      }
      if (r < 0.6) {
        var aO7s = randInt(rng, 0, 6);
        var bO7s = randInt(rng, aO7s + 1, 9);
        var aT7s = randInt(rng, 4, 9);
        var bT7s = randInt(rng, 1, aT7s - 1);
        a = aT7s * 10 + aO7s;
        b = bT7s * 10 + bO7s;
        return {
          spec: { op: "sub", a: a, b: b },
          prompt: a + " − " + b,
          explain: "Regroup a ten: " + a + " − " + b + " = " + (a - b) + ".",
          topic: "regrouping"
        };
      }
      if (r < 0.78) {
        var h7 = randInt(rng, 1, 6);
        var t7 = randInt(rng, 1, 9);
        var o7 = randInt(rng, 1, 9);
        var placeChoice = pickOne(rng, [
          { word: "hundreds", digit: h7, mult: 100 },
          { word: "tens", digit: t7, mult: 10 }
        ]);
        var fullNum = h7 * 100 + t7 * 10 + o7;
        return {
          spec: { op: "digit_val", digit: placeChoice.digit, mult: placeChoice.mult },
          prompt: "In " + fullNum + ", what is the value of the " + placeChoice.digit + "?",
          explain: "The " + placeChoice.digit + " is in the " + placeChoice.word + " place, so its value is " + (placeChoice.digit * placeChoice.mult) + ".",
          topic: "place-value"
        };
      }
      if (r < 0.9) {
        var step7 = pickOne(rng, [3, 4, 6, 7]);
        var start7 = randInt(rng, 2, 15);
        return skipPrompt(rng, start7, step7, 4);
      }
      var paid7 = pickOne(rng, [50, 75, 100]);
      var cost7 = randInt(rng, 12, paid7 - 5);
      return {
        spec: { op: "change", paid: paid7, cost: cost7 },
        prompt: "You pay " + paid7 + "¢ for a sticker that costs " + cost7 + "¢. How much change do you get?",
        explain: paid7 + "¢ − " + cost7 + "¢ = " + (paid7 - cost7) + "¢.",
        unit: "¢",
        topic: "money"
      };
    }

    if (level === 8) {
      if (r < 0.25) {
        a = pickOne(rng, [2, 5, 10]);
        b = randInt(rng, 1, 12);
        return {
          spec: { op: "mul", a: a, b: b },
          prompt: a + " × " + b,
          explain: a + " groups of " + b + " is " + (a * b) + ".",
          topic: "multiplication"
        };
      }
      if (r < 0.48) {
        var groups = pickOne(rng, [2, 3, 4, 5, 10]);
        var each = randInt(rng, 2, 7);
        var name = pickOne(rng, NAMES);
        var item = pickOne(rng, ITEMS);
        return {
          spec: { op: "mul", a: groups, b: each },
          prompt: name + " has " + groups + " bags with " + each + " " + item + " in each bag. How many " + item + " in all?",
          explain: groups + " equal groups of " + each + " make " + (groups * each) + ".",
          topic: "equal-groups"
        };
      }
      if (r < 0.65) {
        var step8 = pickOne(rng, [3, 4, 5, 6, 10]);
        var start8 = step8 * randInt(rng, 3, 12);
        return skipPrompt(rng, start8, step8, 4);
      }
      if (r < 0.82) {
        var startT = randInt(rng, 5, 25);
        var endT = startT + pickOne(rng, [15, 20, 25, 30, 35]);
        return {
          spec: { op: "elapsed", start: startT, end: endT },
          prompt: "Reading started at 4:" + (startT < 10 ? "0" : "") + startT + " and ended at 4:" + endT + ". How many minutes did she read?",
          explain: endT + " − " + startT + " = " + (endT - startT) + " minutes.",
          topic: "time"
        };
      }
      a = randInt(rng, 35, 95);
      b = randInt(rng, 16, 48);
      if ((a % 10) + (b % 10) < 10) b += 6;
      return {
        spec: { op: "add", a: a, b: b },
        prompt: a + " + " + b,
        explain: a + " plus " + b + " is " + (a + b) + ".",
        topic: "regrouping"
      };
    }

    if (level === 9) {
      if (r < 0.28) {
        a = randInt(rng, 3, 9);
        b = randInt(rng, 3, 9);
        return {
          spec: { op: "mul", a: a, b: b },
          prompt: a + " × " + b,
          explain: a + " times " + b + " is " + (a * b) + ".",
          topic: "multiplication"
        };
      }
      if (r < 0.52) {
        b = randInt(rng, 2, 9);
        c = randInt(rng, 2, 9);
        a = b * c;
        return {
          spec: { op: "div", a: a, b: b },
          prompt: a + " ÷ " + b,
          explain: b + " times " + c + " is " + a + ", so " + a + " ÷ " + b + " = " + c + ".",
          topic: "division"
        };
      }
      if (r < 0.68) {
        var h9 = randInt(rng, 1, 9);
        var t9 = randInt(rng, 0, 9);
        var o9 = randInt(rng, 0, 9);
        return {
          spec: { op: "place", hundreds: h9, tens: t9, ones: o9 },
          prompt: "What number has " + h9 + " hundreds, " + t9 + " tens, and " + o9 + " ones?",
          explain: (h9 * 100) + " + " + (t9 * 10) + " + " + o9 + " = " + (h9 * 100 + t9 * 10 + o9) + ".",
          topic: "place-value"
        };
      }
      if (r < 0.84) {
        var w9 = randInt(rng, 3, 12);
        var hRect = randInt(rng, 2, 10);
        if (w9 === hRect) {
          return {
            spec: { op: "perim_sq", s: w9 },
            prompt: "A square has sides of length " + w9 + ". What is its perimeter?",
            explain: "A square has 4 equal sides: 4 × " + w9 + " = " + (4 * w9) + ".",
            topic: "shapes"
          };
        }
        return {
          spec: { op: "perim_rect", w: w9, h: hRect },
          prompt: "A rectangle is " + w9 + " units long and " + hRect + " units wide. What is its perimeter?",
          explain: "Perimeter = " + w9 + " + " + hRect + " + " + w9 + " + " + hRect + " = " + (2 * (w9 + hRect)) + ".",
          topic: "shapes"
        };
      }
      var eqG = randInt(rng, 3, 8);
      var eqE = randInt(rng, 3, 9);
      return {
        spec: { op: "div", a: eqG * eqE, b: eqG },
        prompt: (eqG * eqE) + " " + pickOne(rng, ITEMS) + " are shared equally among " + eqG + " friends. How many does each friend get?",
        explain: (eqG * eqE) + " ÷ " + eqG + " = " + eqE + ".",
        topic: "equal-groups"
      };
    }

    /* Level 10: stretch / 2nd-3rd grade enrichment */
    if (r < 0.22) {
      a = randInt(rng, 2, 6);
      b = randInt(rng, 2, 7);
      c = randInt(rng, 1, 9);
      return {
        spec: { op: "muladd", a: a, b: b, c: c },
        prompt: a + " × " + b + " + " + c,
        explain: a + " × " + b + " = " + (a * b) + ", plus " + c + " is " + (a * b + c) + ".",
        topic: "multiplication"
      };
    }
    if (r < 0.38) {
      a = randInt(rng, 3, 7);
      b = randInt(rng, 3, 7);
      c = randInt(rng, 1, Math.min(12, a * b - 1));
      return {
        spec: { op: "mulsub", a: a, b: b, c: c },
        prompt: a + " × " + b + " − " + c,
        explain: a + " × " + b + " = " + (a * b) + ", minus " + c + " is " + (a * b - c) + ".",
        topic: "multiplication"
      };
    }
    if (r < 0.54) {
      a = randInt(rng, 3, 9);
      b = randInt(rng, 3, 9);
      return {
        spec: { op: "missing_mul", a: a, prod: a * b },
        prompt: a + " × __ = " + (a * b),
        explain: (a * b) + " ÷ " + a + " = " + b + ".",
        topic: "missing-addend"
      };
    }
    if (r < 0.7) {
      var denom = pickOne(rng, [2, 3, 4]);
      var mult = randInt(rng, 2, 10);
      var total = denom * mult;
      var fracName = denom === 2 ? "1/2" : denom === 3 ? "1/3" : "1/4";
      return {
        spec: { op: "frac_of", total: total, denom: denom },
        prompt: "What is " + fracName + " of " + total + "?",
        explain: total + " divided into " + denom + " equal parts is " + mult + ".",
        topic: "fractions"
      };
    }
    if (r < 0.85) {
      a = randInt(rng, 120, 480);
      b = randInt(rng, 25, 190);
      return {
        spec: { op: "add", a: a, b: b },
        prompt: a + " + " + b,
        explain: a + " plus " + b + " is " + (a + b) + ".",
        topic: "regrouping"
      };
    }
    var g10 = randInt(rng, 3, 6);
    var e10 = randInt(rng, 3, 6);
    var m10 = randInt(rng, 2, Math.min(8, g10 * e10 - 1));
    return {
      spec: { op: "mulsub", a: g10, b: e10, c: m10 },
      prompt: "There are " + g10 + " boxes with " + e10 + " cookies each. " + pickOne(rng, NAMES) + " eats " + m10 + " cookies. How many are left?",
      explain: g10 + " × " + e10 + " = " + (g10 * e10) + ", minus " + m10 + " = " + (g10 * e10 - m10) + ".",
      topic: "word-problem"
    };
  }

  function mathId(level, prompt) {
    return "math-" + level + "-" + String(prompt).replace(/\s+/g, "").slice(0, 60);
  }

  function blocked(avoid, prompt, id) {
    if (!avoid) return false;
    if (prompt && avoid[prompt] === true) return true;
    if (id && avoid[id] === true) return true;
    return false;
  }

  function isPrevious(avoid, prompt, id) {
    var last = avoid && avoid._last;
    if (!last) return false;
    var i;
    for (i = 0; i < last.length; i++) {
      if (last[i] && (last[i] === prompt || last[i] === id)) return true;
    }
    return false;
  }

  function generateMath(level, rng, avoid) {
    level = Math.round(Number(level) || 1);
    if (level < 1) level = 1;
    if (level > 10) level = 10;
    avoid = avoid || {};
    rng = rng || Math.random;
    var built = null;
    var spare = null;
    var tries = 0;
    while (tries < 100) {
      tries += 1;
      var candidate = specFor(level, rng);
      var id = mathId(level, candidate.prompt);
      if (!blocked(avoid, candidate.prompt, id)) {
        built = candidate;
        break;
      }
      if (!isPrevious(avoid, candidate.prompt, id)) spare = candidate;
    }
    if (!built) built = spare || specFor(level, rng);
    var answer = solve(built.spec);
    var ansText = formatUnit(answer, built.unit);
    return {
      id: mathId(level, built.prompt),
      subject: "math",
      level: level,
      topic: built.topic || "math",
      prompt: built.prompt,
      choices: shuffle(choicesFor(rng, answer, built.unit), rng),
      answer: ansText,
      unit: built.unit || "",
      explain: built.explain,
      spec: built.spec,
      speak: built.prompt,
      speakLang: "en-US"
    };
  }

  root.QMath = { generateMath: generateMath, solve: solve };
  if (typeof module !== "undefined" && module.exports) module.exports = root.QMath;
})(typeof globalThis !== "undefined" ? globalThis : this);
