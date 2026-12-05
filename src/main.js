import kaplay from "kaplay";
import { loadAssets } from "./assets.js";
import { LEVELS } from "./levels.js";
import { sfx, playMusic, toggleMute } from "./sfx.js";
import * as D from "./dialogue.js";

// ---------------------------------------------------------------
// Screen: the game draws into a 320x180 buffer at 1x, then the canvas is
// scaled up by a whole number with CSS so every pixel stays square and sharp.
// ---------------------------------------------------------------
const W = 320;
const H = 180;

const k = kaplay({
  width: W,
  height: H,
  scale: 1,
  pixelDensity: 1,
  crisp: true,
  texFilter: "nearest",
  background: [27, 16, 39],
  global: false,
  debug: false,
});

function fitCanvas() {
  const s = Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
  const c = k.canvas;
  c.style.width = `${W * s}px`;
  c.style.height = `${H * s}px`;
}
fitCanvas();
window.addEventListener("resize", fitCanvas);

loadAssets(k);

// M toggles sound on every screen
window.addEventListener("keydown", (e) => {
  if (e.repeat || (e.key !== "m" && e.key !== "M")) return;
  const m = toggleMute();
  const note = k.add([k.fixed(), k.z(200), k.opacity(1), k.lifespan(1, { fade: 0.4 })]);
  note.add([k.rect(64, 13), k.color(0, 0, 0), k.opacity(0.5), k.pos(W / 2 - 32, 16)]);
  note.add([k.text(m ? "sound off" : "sound on", { font: "pixel", size: 8 }), k.pos(W / 2 - 22, 19), k.color(255, 255, 255)]);
});

// ---------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------
const TILE = 16;
const GRAVITY = 700;
const SPEED = 90;
const JUMP = 300;
const SPRING_JUMP = 420;
const SPRING_BUMP_JUMP = 480;
const BUMP_SPEED = 460;
const COYOTE = 0.08;

const PINK = k.rgb(214, 46, 102);
const PLUM = k.rgb(84, 36, 66);
const WHITE = k.rgb(255, 255, 255);

const txt = (s, opt = {}) => k.text(s, { font: opt.big ? "pixel16" : "pixel", size: opt.big ? 16 : 8, ...opt });

// Text drawn centred on (x, y) but snapped so every glyph lands on whole pixels.
const measure = (s, big = false) => k.formatText({ text: s, font: big ? "pixel16" : "pixel", size: big ? 16 : 8 });
function centerText(textComp, x, y, extra = []) {
  const o = k.add([textComp, k.pos(0, 0), ...extra, { cx: x, cy: y }]);
  o.recenter = () => {
    const m = measure(o.text, o.textSize === 16);
    o.pos = k.vec2(Math.round(o.cx - m.width / 2), Math.round(o.cy - m.height / 2));
  };
  o.recenter();
  o.onUpdate(o.recenter); // glyph sizes are only known once the font is ready
  return o;
}

// Game-wide progress
const state = { level: 0, candles: 0, hearts: 0, heartsTotal: 0, seenBump: false };
const resetState = () => Object.assign(state, { level: 0, candles: 0, hearts: 0, heartsTotal: 0, seenBump: false });

const TEST = import.meta.env.DEV && new URLSearchParams(location.search).has("test");
const wait = (t) => new Promise((r) => k.wait(t, r));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ---------------------------------------------------------------
// Speech bubbles
// ---------------------------------------------------------------
function createTalker() {
  let current = null; // { target, text, shown, hold, resolve }
  const queue = [];

  const next = () => {
    current = queue.shift() || null;
  };

  const say = (target, text, { urgent = false } = {}) =>
    new Promise((resolve) => {
      const item = { target, text, shown: 0, hold: 1.6 + text.length * 0.045, resolve };
      if (urgent) {
        current?.resolve();
        queue.length = 0;
        current = item;
      } else {
        queue.push(item);
        if (!current) next();
      }
    });

  const busy = () => !!current || queue.length > 0;

  const bubble = k.add([
    k.pos(0, 0),
    k.z(80),
    {
      update() {
        if (!current) return;
        const before = Math.floor(current.shown);
        current.shown += k.dt() * 45;
        if (Math.floor(current.shown) !== before && current.shown < current.text.length && current.text[before] !== " ") {
          if (before % 2 === 0) sfx.talk();
        }
        if (current.shown >= current.text.length) {
          current.hold -= k.dt();
          if (current.hold <= 0) {
            current.resolve();
            next();
          }
        }
      },
      draw() {
        if (!current || !current.target.exists()) return;
        const t = current.target;
        const shown = current.text.slice(0, Math.floor(current.shown));
        const natural = k.formatText({ text: current.text, font: "pixel", size: 8 });
        const wrap = natural.width > 132 ? 132 : Math.ceil(natural.width) + 1;
        const full = k.formatText({ text: current.text, font: "pixel", size: 8, width: wrap, lineSpacing: 2 });
        const bw = wrap + 10;
        const bh = Math.ceil(full.height) + 8;
        const cam = k.getCamPos();
        const left = cam.x - W / 2;
        const top = cam.y - H / 2;
        let x = Math.round(t.pos.x - bw / 2);
        x = Math.max(Math.round(left) + 2, Math.min(x, Math.round(left + W) - bw - 2));
        let y = Math.round(t.pos.y - 46 - bh);
        y = Math.max(Math.round(top) + 16, y);
        const tailX = Math.max(x + 6, Math.min(Math.round(t.pos.x), x + bw - 6));
        k.drawRect({ pos: k.vec2(x, y), width: bw, height: bh, color: WHITE, outline: { width: 1, color: PLUM } });
        k.drawTriangle({
          p1: k.vec2(tailX - 3, y + bh - 1),
          p2: k.vec2(tailX + 3, y + bh - 1),
          p3: k.vec2(tailX, y + bh + 4),
          color: WHITE,
        });
        k.drawLine({ p1: k.vec2(tailX - 3, y + bh), p2: k.vec2(tailX, y + bh + 4), width: 1, color: PLUM });
        k.drawLine({ p1: k.vec2(tailX + 3, y + bh), p2: k.vec2(tailX, y + bh + 4), width: 1, color: PLUM });
        k.drawText({ text: shown, font: "pixel", size: 8, width: wrap, lineSpacing: 2, pos: k.vec2(x + 5, y + 5), color: PLUM });
      },
    },
  ]);

  return { say, busy, bubble, clear: () => { current?.resolve(); queue.length = 0; current = null; } };
}

// ---------------------------------------------------------------
// Little effects
// ---------------------------------------------------------------
function heartBurst(p, count = 8, speed = [40, 90], life = 0.6) {
  for (let i = 0; i < count; i++) {
    const a = (360 / count) * i + k.rand(-10, 10);
    k.add([
      k.sprite("heart"),
      k.pos(p),
      k.anchor("center"),
      k.move(a, k.rand(speed[0], speed[1])),
      k.opacity(1),
      k.lifespan(life, { fade: life / 2 }),
      k.z(70),
    ]);
  }
}

function popText(p, s, color = PINK) {
  const o = k.add([txt(s), k.pos(p), k.color(color), k.opacity(1), k.lifespan(0.7, { fade: 0.4 }), k.z(75), { cx: p.x, cy: p.y }]);
  const place = () => {
    const m = measure(s);
    o.pos = k.vec2(Math.round(o.cx - m.width / 2), Math.round(o.cy - m.height / 2));
  };
  o.onUpdate(() => {
    o.cy -= 24 * k.dt();
    place();
  });
  place();
}

function puff(p) {
  for (let i = 0; i < 6; i++) {
    k.add([
      k.rect(3, 3),
      k.color(220, 215, 235),
      k.pos(p),
      k.anchor("center"),
      k.move(i * 60 + k.rand(-15, 15), k.rand(20, 45)),
      k.opacity(1),
      k.lifespan(0.4, { fade: 0.3 }),
      k.z(70),
    ]);
  }
}

function dust(p, dir = 0) {
  for (let i = 0; i < 4; i++) {
    const a = dir === 0 ? (i < 2 ? 180 + k.rand(0, 25) : -k.rand(0, 25)) : dir > 0 ? 180 + k.rand(0, 30) : -k.rand(0, 30);
    k.add([k.rect(2, 2), k.color(235, 225, 230), k.pos(Math.round(p.x), Math.round(p.y) - 2), k.move(a, k.rand(15, 35)), k.opacity(0.9), k.lifespan(0.3, { fade: 0.2 }), k.z(9)]);
  }
}

// ---------------------------------------------------------------
// Title
// ---------------------------------------------------------------
k.scene("title", () => {
  playMusic("main");
  k.setBackground(255, 214, 230);
  for (let i = 0; i < 6; i++) k.add([k.sprite("cloud"), k.pos(i * 60 + k.rand(0, 20), k.rand(10, 70)), k.move(k.LEFT, 4)]);
  centerText(txt(D.TITLE, { big: true }), W / 2, 34, [k.color(PINK)]);
  centerText(txt("a tiny adventure"), W / 2, 52, [k.color(PLUM)]);
  k.add([k.sprite("heart"), k.pos(W / 2, 70), k.anchor("center")]);
  k.add([k.sprite("duo", { anim: "her-idle" }), k.pos(W / 2 - 14, 132), k.anchor("bot")]);
  k.add([k.sprite("duo", { anim: "him-idle", flipX: true }), k.pos(W / 2 + 14, 132), k.anchor("bot")]);
  k.add([k.rect(W, 48), k.pos(0, 132), k.color(150, 95, 80)]);
  k.add([k.rect(W, 2), k.pos(0, 132), k.color(120, 210, 120)]);
  const prompt = centerText(txt("press ENTER to start"), W / 2, 150, [k.color(WHITE), k.opacity(1)]);
  centerText(txt("arrows move   space jump   down in the air: booty bump   M: sound"), W / 2, 166, [k.color(255, 220, 230)]);
  k.loop(0.5, () => (prompt.opacity = prompt.opacity ? 0 : 1));
  const start = () => {
    resetState();
    k.go("card", { level: 0 });
  };
  k.onKeyPress(["enter", "space"], start);
  k.onMousePress(start);
});

// ---------------------------------------------------------------
// Level card
// ---------------------------------------------------------------
k.scene("card", ({ level }) => {
  const L = LEVELS[level];
  k.setBackground(...L.sky);
  const dark = L.sky[0] + L.sky[1] + L.sky[2] < 300;
  centerText(txt(`LEVEL ${level + 1}`), W / 2, 70, [k.color(dark ? WHITE : PLUM)]);
  centerText(txt(L.name, { big: true }), W / 2, 88, [k.color(dark ? k.rgb(255, 170, 200) : PINK)]);
  k.add([k.sprite("candle", { anim: "flicker" }), k.pos(W / 2 - 18, 112), k.anchor("center")]);
  k.add([txt(`${state.candles}/${D.AGE}`), k.pos(W / 2 - 8, 112), k.anchor("left"), k.color(dark ? WHITE : PLUM)]);
  let gone = false;
  const go = () => {
    if (gone) return;
    gone = true;
    k.go("game", { level });
  };
  k.wait(1.8, go);
  k.onKeyPress(["enter", "space"], go);
});

// ---------------------------------------------------------------
// Gameplay
// ---------------------------------------------------------------
k.scene("game", ({ level }) => {
  playMusic("main");
  state.level = level;
  const L = LEVELS[level];
  const lines = D.LEVEL_LINES[level] || {};
  const isLast = level === LEVELS.length - 1;
  k.setGravity(GRAVITY);
  k.setBackground(...L.sky);
  const dark = L.sky[0] + L.sky[1] + L.sky[2] < 300;

  // Pull speech triggers and moving platforms out of the map
  const triggers = [];
  const movers = [];
  const map = L.map.map((row, y) => {
    let out = "";
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (/[1-9]/.test(ch)) {
        triggers.push({ x: x * TILE, id: ch, fired: false });
        out += " ";
      } else if (ch === "m") {
        if (row[x - 1] !== "m") {
          let n = 0;
          while (row[x + n] === "m") n++;
          movers.push({ x: x * TILE, y: y * TILE, w: n * TILE });
        }
        out += " ";
      } else out += ch;
    }
    return out;
  });
  triggers.sort((a, b) => a.x - b.x);

  const levelW = map[0].length * TILE;
  const levelH = map.length * TILE;

  // Background decoration
  if (dark) {
    for (let i = 0; i < 70; i++) {
      k.add([k.rect(1, 1), k.pos(Math.floor(k.rand(0, levelW)), Math.floor(k.rand(0, levelH - 40))), k.color(255, 240, 200), k.opacity(k.rand(0.4, 1)), k.z(-20)]);
    }
  }
  for (let i = 0; i < Math.ceil(levelW / 90); i++) {
    k.add([k.sprite("cloud"), k.pos(Math.floor(i * 90 + k.rand(0, 40)), Math.floor(k.rand(4, 60))), k.opacity(dark ? 0.25 : 0.9), k.z(-10)]);
  }

  const level_ = k.addLevel(map, {
    tileWidth: TILE,
    tileHeight: TILE,
    tiles: {
      "=": () => [k.sprite("ground"), k.area(), k.body({ isStatic: true })],
      "#": () => [k.sprite("dirt"), k.area(), k.body({ isStatic: true })],
      "-": () => [k.sprite("platform"), k.area(), k.body({ isStatic: true }), "oneway"],
      h: () => [k.sprite("heart"), k.area(), k.anchor("center"), k.pos(8, 8), "heart", { base: null }],
      c: () => [k.sprite("candle", { anim: "flicker" }), k.area(), k.anchor("center"), k.pos(8, 8), "candle", { base: null }],
      b: () => [k.sprite("giftbox"), k.area(), k.body({ isStatic: true }), "box"],
      s: () => [k.sprite("spring"), k.area(), k.body({ isStatic: true }), k.pos(0, 8), "spring"],
      w: () => [k.sprite("worry", { anim: "float" }), k.area({ scale: k.vec2(0.75, 0.7) }), k.anchor("center"), k.pos(8, 8), "worry", { base: null, phase: k.rand(0, 6) }],
      C: () => [k.sprite("flag", { frame: 0 }), k.area(), k.anchor("bot"), k.pos(8, 16), "flag", { lit: false }],
      X: () => [k.sprite("door"), k.area({ scale: k.vec2(0.5, 1) }), k.anchor("bot"), k.pos(8, 16), "door"],
      E: () => [k.sprite("duo", { anim: "him-idle", flipX: true }), k.anchor("bot"), k.pos(8, 16), k.z(5), "partner"],
      P: () => [k.pos(8, 16), "spawn"],
    },
  });

  for (const [i, m] of movers.entries()) {
    k.add([
      k.sprite("platform", { width: m.w, height: 8, tiled: true }),
      k.color(205, 185, 255),
      k.pos(m.x, m.y),
      k.area(),
      k.body({ isStatic: true }),
      "mover",
      "oneway",
      { baseX: m.x, phase: i * 1.7 },
    ]);
  }

  const spawn0 = level_.get("spawn")[0].worldPos();
  let checkpoint = spawn0.clone();
  const levelHearts = level_.get("heart").length;
  state.heartsTotal += levelHearts;
  let heartsHere = 0;

  const player = k.add([
    k.sprite("duo", { anim: "her-idle" }),
    k.pos(spawn0),
    k.anchor("bot"),
    k.area({ scale: k.vec2(0.6, 0.85) }),
    k.body(),
    k.color(255, 255, 255),
    k.opacity(1),
    k.z(10),
    { bumping: false, lastGround: 0, invuln: 0, locked: false, lastDir: 0 },
  ]);

  const talker = createTalker();
  const say = (t, o) => talker.say(player, t, o);

  // One-way platforms: solid only when she comes down onto them from above
  player.onBeforePhysicsResolve((col) => {
    if (!col.target.is("oneway")) return;
    const top = col.target.worldPos().y;
    const cameFromAbove = player.pos.y - Math.max(0, player.vel.y) * k.dt() - 1 <= top + 2;
    if (player.vel.y < 0 || !cameFromAbove) col.preventResolution();
  });

  // Test hook: open the game with ?test to drive it from the browser console
  // Virtual input, used by the automated playtest bot (?test only)
  const vin = { left: false, right: false };
  if (TEST) window.__game = { k, player, level: level_, state, talker, vin, map, movers: () => k.get("mover"), jump: () => tryJump(), bump: () => tryBump(), releaseJump: () => releaseJump() };

  // HUD
  const hud = k.add([k.fixed(), k.z(100)]);
  hud.add([k.rect(W, 13), k.pos(0, 0), k.color(0, 0, 0), k.opacity(0.18)]);
  hud.add([k.sprite("heart"), k.pos(4, 2)]);
  const heartTxt = hud.add([txt(""), k.pos(17, 3), k.color(WHITE)]);
  hud.add([k.sprite("candle", { frame: 0 }), k.pos(56, 0)]);
  const candleTxt = hud.add([txt(""), k.pos(66, 3), k.color(WHITE)]);
  hud.add([txt(`${level + 1}. ${L.name}`), k.pos(W - 4, 3), k.anchor("topright"), k.color(WHITE)]);
  const updateHud = () => {
    heartTxt.text = `${heartsHere}/${levelHearts}`;
    candleTxt.text = `${state.candles}/${D.AGE}`;
  };
  updateHud();

  // Intro lines
  if (level === 0) D.INTRO.forEach((l) => say(l));

  // ---------- Input ----------
  let lastInput = k.time();
  let lastIdleLine = 0;

  const anim = (name) => {
    const full = `her-${name}`;
    if (player.getCurAnim()?.name !== full) player.play(full);
  };

  let jumpBuffered = -1;
  const tryJump = () => {
    if (player.locked) return;
    lastInput = k.time();
    if (player.isGrounded() || k.time() - player.lastGround < COYOTE) {
      player.jump(JUMP);
      player.lastGround = -1;
      jumpBuffered = -1;
      sfx.jump();
      dust(player.pos);
    } else jumpBuffered = k.time(); // pressed a bit early: jump as soon as she lands
  };
  const releaseJump = () => {
    if (!player.locked && !player.bumping && player.vel.y < 0) player.vel.y *= 0.45;
  };
  const tryBump = () => {
    if (player.locked || player.isGrounded() || player.bumping) return;
    lastInput = k.time();
    player.bumping = true;
    player.vel.y = BUMP_SPEED;
    sfx.boop();
  };
  k.onKeyPress(["space", "up", "w"], tryJump);
  k.onKeyRelease(["space", "up", "w"], releaseJump);
  k.onKeyPress(["down", "s"], tryBump);

  // ---------- Landing ----------
  player.onGround(() => {
    const plat = player.curPlatform();
    const wasBump = player.bumping;
    player.bumping = false;
    if (plat?.is("spring")) {
      player.jump(wasBump ? SPRING_BUMP_JUMP : SPRING_JUMP);
      sfx.spring();
      return;
    }
    if (!wasBump) dust(player.pos);
    if (!wasBump && k.time() - jumpBuffered < 0.12) {
      k.wait(0, tryJump);
      return;
    }
    if (wasBump) {
      sfx.bumpLand();
      k.shake(2);
      heartBurst(player.pos.add(0, -4), 6, [50, 80], 0.4);
      if (plat?.is("box")) breakBox(plat);
      if (!state.seenBump || k.rand() < 0.25) {
        state.seenBump = true;
        say(pick(D.BOOTY_BUMP), { urgent: true });
      }
    }
  });

  function breakBox(b) {
    const p = b.worldPos().add(8, 8);
    k.destroy(b);
    sfx.boxBreak();
    puff(p);
    for (let i = 0; i < 6; i++) {
      k.add([k.rect(3, 3), k.color(i % 2 ? k.rgb(150, 120, 240) : k.rgb(255, 215, 90)), k.pos(p), k.move(200 + i * 25, k.rand(40, 80)), k.opacity(1), k.lifespan(0.5, { fade: 0.3 })]);
    }
    const c = k.add([k.sprite("candle", { anim: "flicker" }), k.pos(p), k.anchor("center"), k.area(), "candle", { base: null }]);
    k.tween(p.y, p.y - 18, 0.35, (v) => (c.pos.y = v), k.easings.easeOutQuad);
  }

  // ---------- Collisions ----------
  player.onCollide("heart", (h) => {
    k.destroy(h);
    heartsHere++;
    state.hearts++;
    sfx.heart();
    popText(h.worldPos().add(0, -6), "+1");
    updateHud();
    if (heartsHere === levelHearts) say(D.ALL_HEARTS, { urgent: true });
  });

  player.onCollide("candle", (c) => {
    if (c.taken) return;
    c.taken = true;
    k.destroy(c);
    state.candles++;
    sfx.candle();
    heartBurst(c.worldPos(), 6, [30, 60], 0.4);
    updateHud();
    const l = D.candleLine(state.candles);
    if (l) say(l, { urgent: true });
  });

  player.onCollide("worry", (w) => {
    if (player.bumping) {
      puff(w.worldPos());
      k.destroy(w);
      sfx.bumpLand();
      player.bumping = false;
      player.jump(260);
      if (k.rand() < 0.5) say(pick(D.BOOTY_BUMP), { urgent: true });
      return;
    }
    if (k.time() < player.invuln) return;
    hurt(D.WORRY_HIT);
  });

  player.onCollide("flag", (f) => {
    if (f.lit) return;
    f.lit = true;
    f.frame = 1;
    checkpoint = f.worldPos().clone();
    sfx.checkpoint();
    popText(f.worldPos().add(0, -24), "checkpoint!");
  });

  player.onCollide("door", () => {
    if (player.locked) return;
    player.locked = true;
    sfx.door();
    talker.clear();
    heartBurst(player.pos.add(0, -20), 12);
    k.wait(0.8, () => k.go("card", { level: level + 1 }));
  });

  function hurt(pool) {
    sfx.hurt();
    k.shake(3);
    player.pos = checkpoint.clone();
    player.vel = k.vec2(0, 0);
    player.bumping = false;
    player.invuln = k.time() + 1.2;
    say(pick(pool), { urgent: true });
  }

  // ---------- Per-frame ----------
  k.onUpdate("heart", (h) => {
    if (h.base === null) h.base = h.pos.y;
    h.pos.y = h.base + Math.round(Math.sin(k.time() * 3 + h.pos.x * 0.1) * 1.5);
  });
  k.onUpdate("candle", (c) => {
    if (c.base === null) c.base = c.pos.y;
  });
  k.onUpdate("worry", (w) => {
    if (w.base === null) w.base = w.pos.x;
    w.pos.x = w.base + Math.sin(k.time() * 1.1 + w.phase) * 34;
    w.flipX = Math.cos(k.time() * 1.1 + w.phase) < 0;
  });
  k.onUpdate("mover", (m) => {
    m.pos.x = Math.round(m.baseX + Math.sin(k.time() * 1.3 + m.phase) * 40);
  });

  const cam = k.vec2(spawn0.x, spawn0.y);
  let subX = 0;
  let lookX = 24;
  let camLookY = spawn0.y;
  let cutscene = false;

  k.onUpdate(() => {
    if (!player.locked) {
      let dir = 0;
      if (k.isKeyDown(["left", "a"]) || vin.left) dir -= 1;
      if (k.isKeyDown(["right", "d"]) || vin.right) dir += 1;
      if (dir !== 0) {
        lastInput = k.time();
        if (player.isGrounded() && player.lastDir !== dir) dust(player.pos, dir);
        player.flipX = dir < 0;
      }
      player.lastDir = dir;
      // Move in whole pixels (keeping the leftover fraction) so she never shimmers between pixels
      subX += dir * SPEED * k.dt();
      const stepX = Math.trunc(subX);
      subX -= stepX;
      player.pos.x = k.clamp(Math.round(player.pos.x) + stepX, 6, levelW - 6);

      if (player.isGrounded()) player.lastGround = k.time();
      const onGround = player.isGrounded() || k.time() - player.lastGround < 0.06;

      if (player.bumping) {
        anim("jump");
        if (Math.floor(k.time() * 30) % 2 === 0) {
          k.add([k.sprite("heart"), k.pos(Math.round(player.pos.x), Math.round(player.pos.y - 22)), k.anchor("center"), k.opacity(0.5), k.lifespan(0.15, { fade: 0.15 }), k.z(8)]);
        }
      } else if (!onGround) anim("jump");
      else if (dir !== 0) anim("walk");
      else anim("idle");

      // Fell off the world
      if (player.pos.y > levelH + 48) hurt(D.FALL);

      // Speech triggers
      for (const t of triggers) {
        if (!t.fired && player.pos.x >= t.x && lines[t.id]) {
          t.fired = true;
          say(lines[t.id]);
        }
      }

      // Idle chatter
      if (k.time() - lastInput > 10 && k.time() - lastIdleLine > 20 && !talker.busy()) {
        lastIdleLine = k.time();
        say(pick(D.IDLE));
      }

      // Blink while invulnerable
      player.opacity = k.time() < player.invuln ? (Math.floor(k.time() * 12) % 2 ? 0.3 : 1) : 1;

      // Reached him
      if (isLast && !cutscene) {
        const him = level_.get("partner")[0];
        if (him && player.pos.x > him.worldPos().x - 72 && player.isGrounded()) {
          cutscene = true;
          ending(him);
        }
      }
    }

    // Smooth camera with a little look-ahead, snapped to whole pixels
    if (player.isGrounded() || player.pos.y > camLookY) camLookY = player.pos.y;
    // Camera x = her position + a look-ahead that eases toward where she faces.
    // Keeping it locked to her (not lagging) means she never jitters on screen.
    lookX += ((player.flipX ? -24 : 24) - lookX) * Math.min(1, k.dt() * 3);
    const target = k.vec2(player.pos.x + lookX, camLookY - 24);
    if (cutscene && ending.focus) {
      cam.x += (ending.focus - cam.x) * Math.min(1, k.dt() * 3);
    } else cam.x = target.x;
    cam.y += (target.y - cam.y) * Math.min(1, k.dt() * 4);
    const cx = k.clamp(cam.x, W / 2, levelW - W / 2);
    const cy = k.clamp(cam.y, H / 2, levelH - H / 2);
    k.setCamPos(Math.round(cx), Math.round(cy));
  });

  // ---------- Ending cutscene ----------
  const walkTo = (obj, x, who, speed = 50) =>
    new Promise((resolve) => {
      obj.play(`${who}-walk`);
      obj.flipX = x < obj.pos.x;
      const ev = obj.onUpdate(() => {
        const d = x - obj.pos.x;
        if (Math.abs(d) <= 1) {
          obj.pos.x = x;
          obj.play(`${who}-idle`);
          ev.cancel();
          resolve();
          return;
        }
        obj.pos.x += Math.sign(d) * Math.min(Math.abs(d), speed * k.dt());
      });
    });

  async function ending(him) {
    player.locked = true;
    player.vel = k.vec2(0, 0);
    talker.clear();
    const hx = him.worldPos().x;
    ending.focus = hx - 20;
    const sayAs = (who, line) => talker.say(who === "him" ? him : player, line.text);

    await walkTo(player, hx - 26, "her");
    player.flipX = false;
    await wait(0.3);
    await sayAs("him", D.ENDING.greet);
    await sayAs("her", D.ENDING.reply);

    // He sneaks around behind her...
    him.z = 4;
    await walkTo(him, player.pos.x - 15, "him", 45);
    him.flipX = false;
    await wait(0.4);
    // ...boop!
    k.tween(him.pos.x, him.pos.x + 3, 0.08, (v) => (him.pos.x = v));
    await wait(0.08);
    sfx.boop();
    popText(player.pos.add(-9, -16), "boop!");
    heartBurst(player.pos.add(-8, -14), 5, [30, 50], 0.5);
    player.jump(170);
    player.color = k.rgb(255, 175, 195);
    player.flipX = true;
    k.tween(him.pos.x, him.pos.x - 3, 0.15, (v) => (him.pos.x = v));
    await wait(0.6);
    await sayAs("her", D.ENDING.shocked);
    await sayAs("him", D.ENDING.cheeky);
    player.color = k.rgb(255, 215, 225);
    await sayAs("her", D.ENDING.lucky);

    // Step apart for the cake
    await walkTo(player, player.pos.x + 64, "her", 60);
    player.flipX = true;
    await sayAs("him", D.ENDING.wish);

    const cakeX = Math.round((him.pos.x + player.pos.x) / 2) - 25;
    const groundY = Math.round(player.pos.y);
    ending.focus = cakeX + 25;
    const cake = k.add([k.sprite("cake"), k.pos(cakeX, groundY - 24), k.z(6), k.opacity(0)]);
    k.tween(0, 1, 0.4, (v) => (cake.opacity = v));
    sfx.heart();
    const flames = [];
    for (let i = 0; i < D.AGE; i++) {
      const cx = cakeX + 4 + i * 2;
      k.add([k.rect(1, 5), k.pos(cx, groundY - 29), k.color(i % 2 ? k.rgb(255, 255, 255) : k.rgb(150, 200, 255)), k.z(6), "cakeBit"]);
      if (i < state.candles) {
        const f = k.add([k.rect(1, 2), k.pos(cx, groundY - 31), k.color(255, 210, 80), k.z(6), "cakeBit", { seed: k.rand(0, 6) }]);
        f.onUpdate(() => (f.color = Math.sin(k.time() * 18 + f.seed) > 0 ? k.rgb(255, 210, 80) : k.rgb(255, 140, 40)));
        flames.push(f);
      }
    }
    const lit = centerText(txt(`${state.candles}/${D.AGE} candles lit`), W / 2, 24, [k.fixed(), k.color(dark ? WHITE : PLUM), k.z(95)]);
    await wait(1.6);
    await talker.say(player, "...");
    if (flames.length) {
      sfx.blow();
      for (const f of flames) {
        k.destroy(f);
        k.add([k.rect(1, 1), k.pos(f.pos), k.color(200, 200, 210), k.move(k.UP, 12), k.opacity(1), k.lifespan(0.6, { fade: 0.4 })]);
        await wait(0.03);
      }
    }
    await wait(0.4);
    await sayAs("her", state.candles >= D.AGE ? D.ENDING.allCandles : D.ENDING.someCandles);
    k.destroy(lit);
    k.tween(1, 0, 0.4, (v) => (cake.opacity = v));
    k.get("cakeBit").forEach((o) => k.destroy(o));
    await wait(0.4);
    k.destroy(cake);

    // Kiss
    const mid = Math.round((him.pos.x + player.pos.x) / 2);
    ending.focus = mid;
    walkTo(him, mid - 6, "him", 35);
    await walkTo(player, mid + 6, "her", 35);
    him.flipX = false;
    player.flipX = true;
    player.play("her-jump");
    await wait(0.4);
    sfx.mwah();
    const kissAt = k.vec2(mid, groundY - 38);
    const big = k.add([k.sprite("heart"), k.pos(kissAt), k.anchor("center"), k.z(90)]);
    popText(kissAt.add(0, -10), "mwah");
    await wait(0.6);
    sfx.fanfare();
    k.destroy(big);
    heartBurst(kissAt, 24, [60, 140], 1.4);
    k.loop(0.15, () => heartBurst(kissAt.add(k.rand(-60, 60), k.rand(-30, 10)), 6, [30, 70], 0.9));
    await wait(1.2);
    player.play("her-idle");
    await wait(1.6);
    k.go("end");
  }
});

// ---------------------------------------------------------------
// Ending card
// ---------------------------------------------------------------
k.scene("end", () => {
  playMusic("soft");
  k.setBackground(255, 214, 230);
  k.loop(0.2, () => {
    k.add([k.sprite("heart"), k.pos(Math.floor(k.rand(0, W)), H + 8), k.anchor("center"), k.move(k.UP, k.rand(18, 40)), k.lifespan(6), k.opacity(0.7), k.z(-1)]);
  });
  centerText(txt(D.END_TITLE, { big: true }), W / 2, 30, [k.color(PINK)]);
  centerText(txt(D.END_SUBTITLE), W / 2, 50, [k.color(PLUM)]);
  k.add([k.sprite("duo", { anim: "her-idle", flipX: true }), k.pos(W / 2 + 6, 128), k.anchor("bot")]);
  k.add([k.sprite("duo", { anim: "him-idle" }), k.pos(W / 2 - 6, 128), k.anchor("bot")]);
  k.add([k.sprite("heart"), k.pos(W / 2, 80), k.anchor("center")]);
  k.add([k.rect(W, 52), k.pos(0, 128), k.color(150, 95, 80)]);
  k.add([k.rect(W, 2), k.pos(0, 128), k.color(120, 210, 120)]);
  centerText(txt(`hearts ${state.hearts}/${state.heartsTotal}    candles ${state.candles}/${D.AGE}`), W / 2, 144, [k.color(WHITE)]);
  const again = centerText(txt("press ENTER to play again"), W / 2, 162, [k.color(255, 220, 230), k.opacity(0)]);
  k.wait(3, () => (again.opacity = 1));
  k.onKeyPress(["enter"], () => {
    if (again.opacity) k.go("title");
  });
});

// ---------------------------------------------------------------
// Countdown lock
// ---------------------------------------------------------------
const unlockTime = new Date(D.UNLOCK_AT).getTime();
const isLocked = () => Date.now() < unlockTime;

k.scene("locked", () => {
  playMusic("soft");
  k.setBackground(52, 50, 104);
  for (let i = 0; i < 60; i++) {
    const s = k.add([k.rect(1, 1), k.pos(Math.floor(k.rand(0, W)), Math.floor(k.rand(0, 120))), k.color(255, 240, 200), k.opacity(1), { seed: k.rand(0, 6) }]);
    s.onUpdate(() => (s.opacity = 0.5 + 0.5 * Math.sin(k.time() * 2 + s.seed)));
  }
  k.add([k.rect(W, 52), k.pos(0, 128), k.color(150, 95, 80)]);
  k.add([k.rect(W, 2), k.pos(0, 128), k.color(120, 210, 120)]);
  const her = k.add([k.sprite("duo", { anim: "her-idle" }), k.pos(W / 2 - 40, 128), k.anchor("bot")]);
  const him = k.add([k.sprite("duo", { anim: "him-idle", flipX: true }), k.pos(W / 2 + 40, 128), k.anchor("bot")]);
  k.add([k.sprite("giftbox"), k.pos(W / 2 - 8, 112)]);
  centerText(txt("something is waiting for you"), W / 2, 14, [k.color(255, 220, 230)]);
  const clock = centerText(txt("", { big: true }), W / 2, 32, [k.color(255, 170, 200)]);
  centerText(txt("opens at midnight"), W / 2, 50, [k.color(255, 220, 230)]);
  centerText(txt("M to mute"), W / 2, 166, [k.color(255, 220, 230)]);
  const talker = createTalker();
  let i = 0;
  const chat = async () => {
    const line = D.LOCKED_LINES[i++ % D.LOCKED_LINES.length];
    await talker.say(line.who === "him" ? him : her, line.text);
    k.wait(1.2, chat);
  };
  chat();
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    const left = Math.max(0, unlockTime - Date.now());
    const s = Math.floor(left / 1000);
    clock.text = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    clock.recenter();
    if (left <= 0) {
      sfx.fanfare();
      k.go("title");
    }
  };
  tick();
  k.loop(0.25, tick);
});

// Start options: ?level=3 jumps straight to level 3 (handy while editing levels)
const params = new URLSearchParams(location.search);
const startLevel = parseInt(params.get("level"), 10);
// Secret bypass for testing before midnight: add ?1gt0v9a5 to the address (change it in PREVIEW_KEY).
const PREVIEW_KEY = "1gt0v9a5";
const skipLock = params.has(PREVIEW_KEY);
const firstScene = () => {
  if (isLocked() && !skipLock) k.go("locked");
  else if (startLevel >= 1 && startLevel <= LEVELS.length) {
    resetState();
    k.go("game", { level: startLevel - 1 });
  } else k.go("title");
};

// ---------------------------------------------------------------
// Opening: a wrapped present. Browsers only allow sound after a click or
// key press, so unwrapping it is what turns the sound on.
// ---------------------------------------------------------------
k.scene("gift", () => {
  k.setBackground(52, 50, 104);
  for (let i = 0; i < 50; i++) {
    const st = k.add([k.rect(1, 1), k.pos(Math.floor(k.rand(0, W)), Math.floor(k.rand(0, H))), k.color(255, 240, 200), k.opacity(1), { seed: k.rand(0, 6) }]);
    st.onUpdate(() => (st.opacity = 0.4 + 0.6 * Math.abs(Math.sin(k.time() * 1.5 + st.seed))));
  }
  centerText(txt(`a gift for ${D.NAME}`), W / 2, 34, [k.color(255, 220, 230)]);
  const hint = centerText(txt("click or press any key to open"), W / 2, 150, [k.color(255, 170, 200), k.opacity(1)]);
  k.loop(0.6, () => (hint.opacity = hint.opacity ? 0 : 1));

  // The present, drawn from pixel rectangles (48x36 box + 52x10 lid)
  const gx = W / 2 - 24;
  const gy = 78;
  const box = k.add([k.pos(gx, gy), { shake: 0 }]);
  const lid = k.add([k.pos(gx - 2, gy - 10)]);
  const r = (parent, x, y, w, h, c) => parent.add([k.rect(w, h), k.pos(x, y), k.color(...c)]);
  r(box, 0, 0, 48, 36, [40, 30, 60]);
  r(box, 1, 1, 46, 34, [120, 90, 220]);
  r(box, 20, 1, 8, 34, [255, 215, 90]);
  r(box, 1, 2, 46, 2, [150, 120, 240]);
  r(lid, 0, 0, 52, 10, [40, 30, 60]);
  r(lid, 1, 1, 50, 8, [150, 120, 240]);
  r(lid, 22, 1, 8, 8, [255, 215, 90]);
  r(lid, 16, -6, 8, 6, [255, 215, 90]);
  r(lid, 28, -6, 8, 6, [255, 215, 90]);
  r(lid, 18, -4, 4, 3, [150, 120, 240]);
  r(lid, 30, -4, 4, 3, [150, 120, 240]);

  // Little wiggle every couple of seconds
  k.onUpdate(() => {
    const t = k.time() % 2.2;
    const dx = t < 0.4 ? Math.round(Math.sin(t * 40)) : 0;
    box.pos.x = gx + dx;
    if (!opened) lid.pos.x = gx - 2 + dx;
  });

  let opened = false;
  const open = async () => {
    if (opened) return;
    opened = true;
    k.destroy(hint);
    sfx.boop();
    k.tween(lid.pos.y, lid.pos.y - 120, 0.6, (v) => (lid.pos.y = Math.round(v)), k.easings.easeOutQuad);
    await wait(0.25);
    sfx.fanfare();
    heartBurst(k.vec2(W / 2, gy + 4), 28, [60, 150], 1.4);
    k.loop(0.12, () => heartBurst(k.vec2(W / 2 + k.rand(-20, 20), gy + 4), 4, [40, 100], 1));
    await wait(1.6);
    firstScene();
  };
  k.onKeyPress(open);
  k.onMousePress(open);
});

k.go("gift");
