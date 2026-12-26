// Gather. Two things and the distance between them, and seven questions about what being close is.
import { answers, clamp, ease, mix, motion, o, r, span, spring, universe } from "./root.mjs";

const FLOOR = 326, STEP = 28, AWAY = 1;
const at = (x, y, inner, more = "") => `<g transform="translate(${r(x)} ${r(y)})${more}">${inner}</g>`;
const fade = (value, inner) => value < 0.01 ? "" : value > 0.99 ? inner : `<g opacity="${o(value)}">${inner}</g>`;

/* What the scene says ------------------------------------------------ */

const some = n => ["none", "one", "two", "three", "four", "five", "all six"][n];
export const words = {
  and: "and",
  // The words under the drawing are Portuguese, because the meeting happens inside them: a guard, the rain, a snail.
  names: ["guarda", "chuva", "caracol"], joined: "guarda-chuva", beside: "guarda na chuva",
  value: ["together", "close", "apart"],
  near: { turned: "Together they became something else: an umbrella.", beside: "Together, and each is still what it was. The guard got wet." },
  closer: { turned: "Closer, one begins to change the other.", beside: "Closer, and still two." },
  apart: { beside: "Apart, they are two: a guard and the rain." },
  extra: [
    [1, "The snail stayed beside them.", "The snail fits in the middle, and both made room."],
    [2, "The line that kept them apart lay down and became the ground under both.", "The line held the water that didn’t pass."],
    [3, "The birds came together too.", "The birds made two groups."],
    [4, "The two pictures became one.", "Each went back to its own picture."],
    [5, "", "A thread was left between them."],
    [6, "Coming close was enough.", "Even from afar, each leans toward the other."],
  ],
  send: ["Send a bird to the right", "Send a bird to the left"], snail: "Touch the snail", snailed: ["The snail came out to look.", "The snail went into its shell."],
  sides: (a, b) => a && b ? `Now there ${a === 1 ? "is one" : `are ${some(a)}`} on one side and ${some(b)} on the other.` : "Now they are all on one side.",
  buttons: { join: "Bring together", part: "Move apart" },
  has: ["changes what things are", "makes room for whoever arrives", "has a line that holds the water", "says who is with whom", "makes two pictures one", "remembers they were once one", "pulls one toward the other"],
  reads: does => `This distance ${does}.`,
  root: "This is the root. Space says who is together before any line does.", rootName: "The root",
  count: n => `Seven questions lead to 128 distances. ${n === 128 ? "You’ve opened all of them." : `${n} have grown here.`}`,
};

/* Who is here -------------------------------------------------------- */

const CLOUD = "M-42 16c-20 0-18-25 2-24 2-18 29-20 37-6 10-11 33-4 31 11 21-2 24 19 6 19Z";
const DROPS = Array.from({ length: 18 }, (_, i) => [-46 + (i % 6) * 18 + (Math.floor(i / 6) % 2) * 8, ((i * 7) % 18) / 18]);
// Around an open umbrella the rain spreads out.
const SIDES = Array.from({ length: 12 }, (_, i) => [[-86, -71, 74, 90][i % 4], ((i * 5) % 12) / 12]);

const reach = up => [mix(20, 25, up), mix(-42, -78, up)];

function guard(up, wet, closed) {
  const hand = reach(up);
  return `<path class="gather-line" d="M-7-34V-2h-6M7-34V-2h7"/><path class="gather-line" d="M-14-74q-11 14-8 30"/><path class="gather-line gather-warm" d="M-18-30C-20-70-14-88 0-88S20-70 18-30Z"/><path class="gather-line" d="M-18-48H18M0-84V-30"/>`
    + fade(closed, `<path class="gather-line gather-warm" d="M22-46l-5 28 5 14Z"/><path class="gather-line gather-cool" d="M22-46l5 28-5 14Z"/><path class="gather-line" d="M22-46v-6q0-6 6-5"/>`)
    + `<path class="gather-line" d="M13-74Q${r(mix(24, 22, up))} ${r(mix(-62, -60, up))} ${r(hand[0])} ${r(hand[1])}"/><g data-theme="light"><circle class="gather-line gather-paper" cy="-101" r="14"/><path class="gather-dot" d="M2-101h.1M9-101h.1"/><path class="gather-line" d="${wet > 0.5 ? "M1-91q4-4 8 0" : "M1-94q4 4 8 0"}"/><path class="gather-line gather-warm" d="M-15-106C-17-126 17-126 15-106Z"/></g><path class="gather-line" d="M-15-106H22"/>`;
}
// The canopy is made of both: warm panels from one, cool panels from the other.
function canopy(open) {
  const w = 64 * open, top = -52 * open, x = k => r(w * k), dip = r(-9 * open), rib = (a, b) => `M${x(a)} 0Q${x(a * 0.95)} ${r(top * 0.86)} 0 ${r(top)}Q${x(b * 0.95)} ${r(top * 0.86)} ${x(b)} 0Q${x((a + b) / 2)} ${dip} ${x(a)} 0Z`;
  return `<path class="gather-line" d="M0 58V${r(top - 7)}M0 58q0 9 8 8"/>${[[-1, -0.5], [-0.5, 0], [0, 0.5], [0.5, 1]].map(([a, b], i) => `<path class="gather-line gather-${i % 2 ? "cool" : "warm"}" d="${rib(a, b)}"/>`).join("")}`;
}
const snail = shy => {
  const out = 1 - shy;
  return `<path class="gather-line gather-paper" d="M-26 0H${r(mix(12, 27, out))}q${r(8 * out)}-1 ${r(7 * out)}-${r(9 * out)}t-${r(9 * out)}-${r(8 * out)}q-6 9-16 7Z"/>${fade(out, `<path class="gather-line" d="M27-17l-2-11M33-13l6-9"/><path class="gather-dot" d="M25-29h.1M39-23h.1"/>`)}<circle class="gather-line gather-shell" cx="-4" cy="-17" r="16"/><path class="gather-line" d="M-4-17c4-4 8 2 4 6s-12 1-12-6 9-12 15-7"/>`;
};
const bird = `<path class="gather-line" d="M-2 0v-5M3 0v-5"/><path class="gather-line gather-bird" d="M-14-3l6-8c1-8 7-13 13-12 4 1 6 4 6 7l5 2-6 2c0 6-5 10-11 9Z"/><path class="gather-line" d="M-6-9q6 2 8-4"/><path class="gather-dot" d="M6-17h.1"/>`;
const sprout = (i, grown) => `<path class="gather-line gather-stem" d="M0 0q${i % 2 ? 3 : -3}-${r(11 * grown)} 0-${r(22 * grown)}M0-${r(9 * grown)}q${i % 2 ? 9 : -9}-1 ${i % 2 ? 10 : -10}-${r(8 * grown)}"/><circle class="gather-line gather-${i % 2 ? "shell" : "warm"}" cy="-${r(24 * grown)}" r="${r(5 * grown)}"/>`;

/* Where they stand --------------------------------------------------- */

const wire = x => 48 - 12 * ((x - 180) / 180) ** 2;
// Birds in the same group keep one step between them. The gap around the group is what says so.
export const perch = (sides, d) => {
  const seen = [0, 0], left = sides.filter(side => !side).length;
  return sides.map(side => {
    const n = seen[side]++, count = sides.length - left;
    return mix(180 + ((side ? left + n : n) - (sides.length - 1) / 2) * STEP, side ? 330 - (count - 1 - n) * STEP : 30 + n * STEP, ease(clamp(d, 0, 1)));
  });
};
const spots = e => {
  const { d, is } = e, room = 12 * is[1] * d;
  return { gx: mix(164, 86, d) - room, cx: mix(188, 272, d) + room };
};

export function drawGather(e) {
  const { d, is } = e, [turns, guest, line, flock, frames, keeps, pulls] = is, { gx, cx } = spots(e), near = 1 - d;
  const u = turns * ease(1 - span(d, 0.05, 0.42)), lean = pulls * Math.sin(Math.PI * clamp(d, 0, 1) ** 0.6 * 0.82) , wet = ease(1 - span(d, 0.1, 0.45)) * (1 - u);
  const gutter = frames * mix(0, 7, span(d, 0.04, 0.5));
  let s = `<path class="gather-sky" d="M0 0H360V420H0Z"/>`;

  // Two pictures side by side. When they touch, they are one.
  if (frames > 0.01) {
    const a = 180 - gutter, b = 180 + gutter, edge = span(d, 0.02, 0.3);
    s += fade(frames, `<path class="gather-warm-room" d="M12 68H${r(a)}V352H12Z"/><path class="gather-cool-room" d="M${r(b)} 68H348V352H${r(b)}Z"/><path class="gather-line gather-frame" d="M${r(a)} 68H12V352H${r(a)}M${r(b)} 68H348V352H${r(b)}"/>${fade(edge, `<path class="gather-line gather-frame" d="M${r(a)} 68V352M${r(b)} 68V352"/>`)}`);
  }
  const inset = 12 * frames;
  s += `<path class="gather-line" d="M${r(inset)} ${FLOOR}H${r(180 - gutter)}M${r(180 + gutter)} ${FLOOR}H${r(360 - inset)}"/>`;

  // Birds on a wire. Press one and it changes sides.
  if (flock > 0.01) s += fade(flock, `<path class="gather-line gather-wire" d="M0 36Q180 60 360 36"/>${e.birds.map((x, i) => {
    return at(x, wire(x) - e.hop[i], bird, ` scale(${(d < 0.5) === !e.sides[i] ? 1 : -1} 1)`);
  }).join("")}`);

  // The line between them holds the water. When they meet it lies down and becomes the ground.
  const stand = ease(span(d, 0.12, 0.7)), turn = stand * Math.PI / 2, mid = [180, FLOOR - 116 * Math.sin(turn)], along = [-Math.cos(turn), Math.sin(turn)], on = k => [mid[0] + along[0] * k, mid[1] + along[1] * k];
  if (line > 0.01) {
    const half = 116, from = on(-half), to = on(half), grown = line * span(near, 0.72, 1), held = span(d, 0.3, 0.62);
    s += fade(line, `<path class="gather-divider" d="M${r(from[0])} ${r(from[1])}L${r(to[0])} ${r(to[1])}"/>${fade(held, [-88, -52, -16, 20, 62].map((k, i) => { const [x, y] = on(k); return `<path class="gather-drop" d="M${r(x + 7)} ${r(y - 6)}q-5 8 0 10t0-10Z"/>`; }).join(""))}`);
    if (grown > 0.01) s += [-108, -66, 38, 74, 106].map((x, i) => at(180 + x, FLOOR, sprout(i, grown))).join("");
  }

  // The cloud and its rain. Nothing falls under the umbrella.
  const up = Math.max(u, wet), hand = reach(up), over = [gx + hand[0], FLOOR + hand[1] - 58];
  s += [...DROPS, ...(u > 0.05 ? SIDES : [])].map(([dx, start], i) => {
    const t = (((start + e.fall) % 1) + 1) % 1, x = cx + dx - 10 * t, y = mix(126, FLOOR - 14, t), under = u * (Math.abs(x - over[0]) < 66 && y > over[1] - 34 ? 1 : 0);
    return under > 0.98 ? "" : `<path class="gather-rain" opacity="${o((i < DROPS.length ? 1 - under : u) * Math.min(1, t * 8, (1 - t) * 8 + 0.3))}" d="M${r(x)} ${r(y)}l-4 13"/>`;
  }).join("");
  s += at(cx, 106, `<path class="gather-line gather-cloud" d="${CLOUD}"/><path class="gather-dot" d="M-16 0h.1M-6 0h.1"/>`, ` skewX(${r(9 * lean)}) scale(${+(1 + 0.3 * u).toFixed(3)} 1)`);
  if (wet > 0.01) s += fade(wet, `<path class="gather-puddle" d="M${r(gx - 34)} ${FLOOR + 6}q36-9 72 0-36 10-72 0Z"/>`);

  // Whoever arrives finds a place: in the middle while there is room, beside them when there isn't.
  if (guest > 0.01) {
    const gap = (gx + 20 + cx - 40) / 2, x = mix(gx - 62, gap, ease(span(d, 0.35, 0.8))), [lx, ly] = on(mix(74, 62, stand)), k = line;
    s += at(mix(400, mix(x, lx, k), ease(guest)), mix(FLOOR, ly, k), snail(e.shy), ` rotate(${r(-90 * stand * k)})`);
  }

  // A thread is left between those who were once together.
  if (keeps > 0.01) {
    const a = [gx + 20, FLOOR - 42], b = [cx - 30, 122], sag = mix(70, 26, d), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
    s += fade(keeps * span(d, 0.08, 0.3), `<path class="gather-thread" d="M${r(a[0])} ${r(a[1])}Q${r(m[0])} ${r(m[1])} ${r(b[0])} ${r(b[1])}"/>`);
  }
  if (lean > 0.02) s += fade(lean * pulls, `<path class="gather-line gather-pull" d="M${r(gx + 30)} 206q8 10 0 20M${r(gx + 40)} 200q12 16 0 32M${r(cx - 58)} 90q-8 10 0 20M${r(cx - 68)} 84q-12 16 0 32"/>`);
  s += at(gx, FLOOR, guard(up, wet, keeps * turns * span(d, 0.2, 0.45)), ` rotate(${r(8 * lean)})`);
  if (u > 0.02) s += fade(span(u, 0.02, 0.16), at(over[0], over[1], canopy(u)));

  // The words stand under what they name, and close up with them.
  const word = (x, text, value = 1) => value < 0.01 ? "" : `<text class="gather-word" x="${r(x)}" y="396"${value < 1 ? ` opacity="${o(value)}"` : ""}>${text}</text>`, p = ease(clamp(d, 0, 1));
  if (d < 0.08) return s + word(180, turns > 0.5 ? words.joined : words.beside);
  return s + word(mix(mix(128, 141, turns), gx, p), words.names[0]) + word(mix(mix(231, 220, turns), cx, p), words.names[1]) + word(180, words.names[2], guest * span(d, 0.72, 0.95));
}
export const quiet = (d, is, more = {}) => {
  const sides = more.sides ?? [0, 0, 0, 1, 1, 1];
  return { d, is, sides, birds: perch(sides, d), hop: Array(sides.length).fill(0), shy: 0, fall: 0, ...more };
};

/* The page ----------------------------------------------------------- */

function gather(root) {
  const part = name => root.querySelector(`[data-mp-part="${name}"]`), [scene, range, hand, main, touch] = ["scene", "range", "hand", "main", "touch"].map(part);
  let mask = 1, goal = AWAY, shy = 0, fall = 0, told = 2;
  const e = quiet(goal, answers(mask)), speed = { is: Array(7).fill(0), d: [0], birds: Array(6).fill(0), shy: [0], fall: [0] }, on = n => (mask >> n) & 1;
  const zone = d => d < 0.06 ? 0 : d < 0.6 ? 1 : 2;
  touch.innerHTML = [...words.send, words.snail].map(label => `<button type="button" hidden><span class="mp-visually-hidden">${label}</span></button>`).join("");
  const buttons = [...touch.querySelectorAll("button")], perches = () => perch(e.sides, goal);

  function step(dt) {
    answers(mask).forEach((value, i) => { spring(e.is, speed.is, i, value, 80, 16, dt); e.is[i] = clamp(e.is[i], 0, 1); });
    const d = [e.d], s = [e.shy], f = [e.fall];
    spring(d, speed.d, 0, goal, 46, 11, dt); e.d = clamp(d[0], 0, 1.04);
    spring(s, speed.shy, 0, shy, 90, 15, dt); e.shy = clamp(s[0], 0, 1);
    spring(f, speed.fall, 0, fall, 5, 5, dt); e.fall = f[0];
    const to = perch(e.sides, e.d);
    to.forEach((x, i) => { spring(e.birds, speed.birds, i, x, 70, 15, dt); e.hop[i] = Math.min(20, Math.abs(speed.birds[i]) * 0.09); });
    news();
  }
  function news() {
    const here = zone(goal);
    if (here === told || Math.abs(e.d - goal) > 0.03) return;
    told = here;
    const said = [here === 0 ? words.near[on(0) ? "turned" : "beside"] : words[here === 1 ? "closer" : "apart"][on(0) && here === 1 ? "turned" : "beside"]];
    const extra = here === 1 ? [] : words.extra.filter(([i]) => on(i)).map(([, near, far]) => here ? far : near).filter(Boolean);
    // One thing more at a time, so the sentence stays short enough to hear.
    if (extra.length) said.push(extra[turnOf++ % extra.length]);
    grown.say(said.join(" ")); show();
  }
  let turnOf = 0;
  const settled = (value, target, pace, by = 0.003) => Math.abs(value - target) < by && Math.abs(pace) < by * 8;
  const still = () => settled(e.d, goal, speed.d[0]) && settled(e.shy, shy, speed.shy[0]) && settled(e.fall, fall, speed.fall[0], 0.01) && e.is.every((value, i) => settled(value, on(i), speed.is[i])) && perches().every((x, i) => settled(e.birds[i], x, speed.birds[i], 0.2));
  function rest() {
    Object.assign(e, { is: answers(mask), d: goal, shy, fall: 0, birds: perches(), hop: Array(6).fill(0) }); fall = 0;
    for (const name in speed) speed[name].fill(0);
    news();
  }
  const loop = motion({ step, still, rest, paint: () => { scene.innerHTML = drawGather(e); }, after: () => { show(); grown.grow(); } });
  const wake = () => { fall += 1; if (fall - e.fall > 3) fall = Math.ceil(e.fall) + 2; loop.wake(); };
  const grown = universe(root, {
    words, here: mask, parents: [[0, null], [1, 0], [2, 0], [16, 0]],
    thumb: version => drawGather(quiet(version & 1 && !(version & 126) ? 0 : version & 30 ? 1 : version & 32 ? 0.8 : version & 64 ? 0.5 : 0.24, answers(version), { sides: e.sides })),
    change(version) { mask = version; told = zone(goal); show(); wake(); },
  });
  const spot = (button, x, y) => { button.style.left = `${r(x / 3.6)}%`; button.style.top = `${r(y / 4.2)}%`; };
  function show() {
    const where = zone(goal), place = perches();
    main.textContent = where ? words.buttons.join : words.buttons.part;
    range.setAttribute("aria-valuetext", words.value[where]);
    buttons.slice(0, 2).forEach((button, side) => {
      const xs = place.filter((_, i) => e.sides[i] === side), middle = (xs[0] + xs.at(-1)) / 2;
      button.hidden = !(on(3) && goal > 0.4 && xs.length);
      if (xs.length) { spot(button, middle, wire(middle) - 12); button.style.width = `${r((xs.at(-1) - xs[0] + STEP) / 3.6)}%`; }
    });
    buttons[2].hidden = !on(1); buttons[2].setAttribute("aria-pressed", String(!!shy));
    const { gx, cx } = spots({ d: goal, is: answers(mask) });
    if (goal > 0.6) on(2) ? spot(buttons[2], 164, 268) : spot(buttons[2], (gx + cx - 20) / 2, FLOOR - 14); else spot(buttons[2], on(2) ? 106 : gx - 62, FLOOR - 14);
  }
  const set = value => { goal = value; range.value = value * 100; show(); wake(); };
  // Close enough, and they do the rest themselves.
  const letGo = () => { if (on(6)) set(goal < 0.62 ? 0 : 1); };
  range.addEventListener("input", () => set(range.value / 100));
  range.addEventListener("change", letGo);
  // By hand, either one can be pulled from wherever it is held.
  let held = null;
  hand.addEventListener("pointerdown", event => {
    if (event.button) return;
    const box = hand.getBoundingClientRect(), unit = 360 / box.width, { gx, cx } = spots({ d: goal, is: answers(mask) });
    held = { x: event.clientX, from: goal, by: (event.clientX - box.left) * unit > (gx + cx) / 2 ? unit / 84 : -unit / 78 };
    hand.setPointerCapture(event.pointerId);
  });
  hand.addEventListener("pointermove", event => { if (held) set(clamp(held.from + (event.clientX - held.x) * held.by, 0, 1)); });
  hand.addEventListener("lostpointercapture", () => { if (held && Math.abs(goal - held.from) > 0.01) letGo(); held = null; });
  main.addEventListener("click", () => set(zone(goal) ? 0 : AWAY));
  // A group is one button, wide enough for a finger. The bird under the finger goes. By keyboard, the one nearest the other group.
  const pick = (side, event) => {
    const place = perches(), box = scene.getBoundingClientRect(), x = event.detail ? (event.clientX - box.left) / box.width * 360 : 180;
    return e.sides.map((_, i) => i).filter(i => e.sides[i] === side).sort((a, b) => Math.abs(place[a] - x) - Math.abs(place[b] - x))[0];
  };
  buttons.forEach((button, i) => button.addEventListener("click", event => {
    if (i === 2) { shy = 1 - shy; grown.say(words.snailed[shy]); }
    else { e.sides[pick(i, event)] = 1 - i; const left = e.sides.filter(side => !side).length; grown.say(words.sides(left, 6 - left)); }
    show(); wake();
    if (button.hidden) buttons[1 - i].focus({ preventScroll: true });
  }));
  root.querySelectorAll("[hidden]").forEach(node => { if (!touch.contains(node)) node.hidden = false; });
  range.value = goal * 100; show();
  scene.innerHTML = drawGather(e); grown.grow();
}

const root = globalThis.document?.querySelector("#gather");
if (root) gather(root);
