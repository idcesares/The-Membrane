// Open. One door (is anyone home?) and seven questions about what opening is.
import { answers, calm, clamp, ease, mix, motion, o, r, span, spring, universe } from "./root.mjs";

const X0 = 124, X1 = 236, Y0 = 128, Y1 = 316, FAR = 84, WIDE = X1 - X0, AJAR = 0.3;
const HOME = [[212, 310], [180, 312], [146, 311]], DEEP = [180, 293], AWAY = [[298, 376], [94, 380], [34, 376]];

/* What the scene says ------------------------------------------------ */

export const words = {
  and: "and",
  value: ["closed", "ajar", "open"],
  lines: { knock: "Is anyone home?", shut: "Closed, and it’s all in there.", eye: "An eye in the dark.", nap: "Someone is asleep.", lamp: "The light is on.", more: "Another door.", cat: "It was the cat.", asleep: "The cat sleeps on.", awake: "The cat waited up.", deep: "And, at the end, the cat.", out: "Everyone is out." },
  shut: "It closed, and what was inside is still there.",
  ajar: { eye: "Ajar. There’s an eye in the dark.", nap: "Ajar. Someone is asleep in there.", lamp: "Ajar. The light is on in the room.", more: "Ajar. There’s another door behind it." },
  wide: { eye: "Open. The light came on, and it was the cat.", nap: "Open. The cat didn’t even wake up.", lamp: "Open. The cat waited up.", more: "Open. There are three doors, and the cat is behind the last one." },
  hours: ["It’s morning.", "It’s afternoon.", "It’s night."],
  kept: "What you saw is drawn on the door.",
  went: "The cat, the umbrella and the ball went out to the pavement.", came: "Everyone went in before the door closed.",
  mat: ["hi", "again?", "come in", "it’s yours"], known: ["", "The doormat asked: again?", "The doormat now says: come in.", "The doormat says the house is yours."],
  things: ["Call the cat", "Open the umbrella", "Kick the ball"], did: ["Meow.", "The umbrella opened.", "The ball bounced."], undid: "The umbrella closed.", meow: "meow",
  buttons: { peek: "Peek", open: "Open", close: "Close" },
  has: ["lets you peek", "changes with the hour", "lets out whoever is inside", "keeps another door", "folds like paper", "remembers what you saw", "knows you"],
  reads: does => `This door ${does}.`,
  root: "This is the root. The door opens and closes, and nothing is lost in between.", rootName: "The root",
  count: n => `Seven questions open 128 doors. ${n === 128 ? "You’ve opened all of them." : `${n} have grown here.`}`,
};

/* Who lives there ---------------------------------------------------- */

const at = (x, y, size, inner, more = "") => `<g transform="translate(${r(x)} ${r(y)}) scale(${+size.toFixed(3)})"${more}>${inner}</g>`;
const CAT = "M-15 0c-5-16 2-26 11-29l-4-15 8 7h8l8-7-2 17c9 8 9 18 6 27Z";
const cat = (sleep, dark) => {
  const body = dark ? "open-line open-body" : "open-cat";
  return `${sleep < 0.99 ? `<g opacity="${o(1 - sleep)}"><path class="open-tail" d="M18-3c11 1 12-9 7-13"/><path class="${body}" d="${CAT}"/><path class="open-eyes" d="M-1-27h.1M8-27h.1"/></g>` : ""}${sleep > 0.01 ? `<g opacity="${o(sleep)}"><path class="${body}" d="M-21 0c-6-14 8-23 21-22 14 0 25 8 22 22Z"/><path class="${body}" d="M-22 0c-5-8 0-16 8-16l2-6 5 6c7 3 8 11 4 16Z"/><path class="open-nap" d="M-18-7q2 2 4 0M-10-7q2 2 4 0"/></g>` : ""}`;
};
const umbrella = open => {
  const w = mix(5, 27, open), y = mix(-8, -30, open);
  return `<path class="open-line" d="M0-46V-4q0 5 5 5t5-5"/><path class="open-line open-warm" d="M${r(-w)} ${r(y)}Q${r(-w * 0.9)}-44 0-46Q${r(w * 0.9)}-44 ${r(w)} ${r(y)}Q${r(w * 0.66)} ${r(y - 6 * open)} ${r(w * 0.33)} ${r(y)}Q0 ${r(y - 6 * open)} ${r(-w * 0.33)} ${r(y)}Q${r(-w * 0.66)} ${r(y - 6 * open)} ${r(-w)} ${r(y)}Z"/>`;
};
const ball = turn => `<g transform="translate(0-11) rotate(${r(turn)})"><circle class="open-line open-cool" r="11"/><path class="open-line" d="M-11 0Q0-7 11 0M0-11Q-5 0 0 11"/></g>`;
const thing = (i, e, dark, sleep) => i === 0 ? cat(sleep, dark) : i === 1 ? umbrella(ease(e.did)) : ball(-360 * e.out[2] - 200 * e.kick[2]);

/* The door ----------------------------------------------------------- */

const hourOf = h => ((h % 3) + 3) % 3, near = (h, hour) => { const d = Math.abs(hourOf(h) - hour); return Math.max(0, 1 - Math.min(d, 3 - d)); };

function doorway(id, e, level, a) {
  const [, hour, leaves, more, fold, keeps] = e.is, night = hour * near(e.hour, 2), sleep = hour * near(e.hour, 1), last = level === 2;
  const lit = level ? 1 : mix(span(a, 0.34, 0.85), 1, night), edge = mix(X1, mix(FAR, X0 + 22, fold), a), left = Math.max(X0, Math.min(edge, X1)), rise = 15 * Math.sin(Math.PI * 0.9 * a);
  let s = "";
  if (a > 0.004) {
    // Inside there is always a lamp, so the room keeps its own light at night.
    let room = `<path class="open-base" d="M${X0} ${Y0}H${X1}V${Y1}H${X0}Z"/><path class="open-room" d="M${X0} ${Y0}H${X1}V${Y1}H${X0}Z"/><path class="open-floor" d="M${X0} 290H${X1}V${Y1}H${X0}Z"/><path class="open-line" d="M${X0} 290H${X1}"/>`;
    const plain = last ? 0 : level ? 0 : 1 - more;
    if (plain > 0.01) room += `<g opacity="${o(plain)}"><path class="open-line open-body" d="M138 184h26v32h-26Z"/><path class="open-far" d="M142 210l7-11 5 6 4-5 3 10Z"/><path class="open-line" d="M196 ${Y0}V158"/><path class="open-line open-lamp" d="M184 172l6-14h12l6 14Z"/><circle class="open-glow" cx="196" cy="176" r="${r(4 + 22 * lit)}"/></g>`;
    if (!last && (level || more > 0.01)) room += `<g transform="translate(64.8 101.8) scale(.64)" opacity="${o(level ? 1 : more)}">${doorway(`${id}-${level + 1}`, e, level + 1, span(a, 0.3, 1))}</g>`;
    if (last && !e.out[0]) room += at(180, 308, 1.8, cat(sleep));
    if (!level) {
      if (leaves > 0.01) for (const i of [2, 1]) if (!e.out[i]) room += at(...HOME[i], 0.8, thing(i, e, false, sleep), ` opacity="${o(leaves)}"`);
      if (!e.out[0] && more < 0.99) room += at(...HOME[0], 0.95, cat(sleep), ` opacity="${o(1 - more)}"`);
      // The light comes on as the door opens. Before that there is only an eye.
      if (lit < 0.99) room += `<g data-theme="dark" opacity="${o(1 - lit)}"><path class="open-veil" d="M${X0} ${Y0}H${X1}V${Y1}H${X0}Z"/>${more < 0.99 && sleep < 0.5 && !e.out[0] ? `<g opacity="${o(1 - more)}">${at(...HOME[0], 0.95, '<path class="open-eyes" d="M-1-27h.1M8-27h.1"/>')}</g>` : ""}</g>`;
    }
    s += `<clipPath id="${id}-gap"><path d="M${r(left)} ${Y0}H${X1}V${Y1}H${r(left)}Z"/></clipPath><g clip-path="url(#${id}-gap)" data-theme="light">${room}</g>`;
  }
  // The leaf swings on its hinge, or folds toward it like paper.
  const xs = Array.from({ length: 7 }, (_, i) => mix(X0, edge, i / 6)), lift = i => (1 - fold) * rise * (i / 6) + fold * 10 * Math.min(1, a * 2.2) * (i % 2), back = edge < X0;
  const top = xs.map((x, i) => `${r(x)} ${r(Y0 - lift(i))}`), foot = xs.map((x, i) => `${r(x)} ${r(Y1 + lift(i))}`).reverse();
  s += `<path class="open-line open-leaf-${level}" d="M${top.join("L")}L${foot.join("L")}Z"/>`;
  if (fold > 0.01 && a > 0.02) s += `<g opacity="${o(fold)}">${[1, 3, 5].map(i => `<path class="open-shade" d="M${top[i - 1]}L${top[i]}L${foot[6 - i]}L${foot[7 - i]}Z"/><path class="open-line" d="M${top[i]}L${foot[6 - i]}${i < 5 ? `M${top[i + 1]}L${foot[5 - i]}` : ""}"/>`).join("")}</g>`;
  const wide = (edge - X0) / WIDE;
  if (!back && wide > 0.05) {
    let face = `<circle class="open-knob" cx="222" cy="228" r="5"/>`;
    // What was seen stays on the door in chalk.
    if (!level && keeps > 0.01 && e.seen > 0.01) {
      const drawn = d => `<path class="open-chalk" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${o(1 - e.seen)}" d="${d}"/>`;
      face += `<g opacity="${o(keeps)}">${more < 0.99 ? `<g opacity="${o(1 - more)}">${e.nap ? drawn("M150 268c-6-14 8-23 21-22 14 0 25 8 22 22ZM154 261q2 2 4 0M162 261q2 2 4 0") : drawn("M153 268c-5-16 2-26 11-29l-4-15 8 7h8l8-7-2 17c9 8 9 18 6 27ZM167 241h.5M176 241h.5")}${drawn("M196 140V166M184 180l6-14h12l6 14Z")}</g>` : ""}${more > 0.01 ? `<g opacity="${o(more)}">${drawn("M148 270V170H206V270ZM163 270V214H190V270")}</g>` : ""}</g>`;
    }
    s += `<g transform="matrix(${wide.toFixed(3)} ${(-rise * (1 - fold) / WIDE / 2).toFixed(3)} 0 1 ${r(X0 * (1 - wide))} ${r(X0 * rise * (1 - fold) / WIDE / 2)})">${face}</g>`;
  }
  return `${s}<path class="open-line open-frame" d="M${X0} ${Y1}V${Y0}H${X1}V${Y1}"/>`;
}

/* The house ---------------------------------------------------------- */

function house(id, e, dark) {
  const [peeks, hour, leaves, more, fold, , knows] = e.is, m = hourOf(e.hour), night = hour * near(e.hour, 2), nap = hour * near(e.hour, 1), a = e.a, edge = mix(X1, mix(FAR, X0 + 22, fold), a), left = Math.max(X0, edge);
  let s = `<path class="open-sky" d="M0 0H360V420H0Z"/>`;
  if (hour > 0.01) {
    const x = m < 1 ? mix(40, 318, m) : m < 2 ? mix(318, 420, m - 1) : mix(-60, 40, m - 2);
    s += `<g opacity="${o(hour)}"><circle class="open-sun" cx="${r(x)}" cy="${r(62 - 26 * Math.sin(Math.PI * Math.min(m, 1)))}" r="17"/>${dark ? '<path class="open-star" d="M28 98h.1M66 34h.1M112 18h.1M246 22h.1M300 40h.1M334 86h.1M20 160h.1M342 150h.1"/><path class="open-moon" d="M74 66a17 17 0 1 1-16-26 14 14 0 0 0 16 26Z"/>' : ""}</g>`;
  }
  const panes = "M80 170h26v34H80ZM254 170h26v34h-26Z";
  s += `<path class="open-ground" d="M0 316H360V420H0Z"/><path class="open-line" d="M0 316H360"/><path class="open-line open-wall" d="M60 316V106H300V316"/><path class="open-line open-roof" d="M40 110L180 30 320 110Z"/><path class="open-body" d="${panes}"/>${night > 0.01 ? `<path class="open-sun" d="${panes}" opacity="${o(night)}"/>` : ""}<path class="open-line" d="${panes}M93 170v34M80 187h26M267 170v34M254 187h26"/>`;
  const glow = span(a, 0, 0.16) * mix(0.5 * span(a, 0.34, 0.85), 0.75, night);
  if (glow > 0.01) s += `<path class="open-beam" d="M${r(left)} 316H${X1}L${r(X1 + 26 + (X1 - left) * 0.3)} 386H${r(left - 16 - (X1 - left) * 0.3)}Z" opacity="${o(glow)}"/>`;
  if (knows > 0.01) s += `<g opacity="${o(knows)}"><path class="open-line open-mat" d="M126 324H234L246 348H114Z"/><text class="open-mat-text" x="180" y="341">${words.mat[Math.min(words.mat.length, Math.max(1, e.visits)) - 1]}</text></g>`;
  s += doorway(id, e, 0, a);
  if (peeks > 0.01 && a > 0.01) s += `<path class="open-line open-wedge" d="M${r(edge - 3)} 330l17 0-17-9Z" opacity="${o(peeks * span(a, 0.01, 0.06))}"/>`;
  // Whoever comes out crosses the doorstep, and goes back in before it closes.
  for (const i of [1, 2, 0]) {
    const p = ease(e.out[i]);
    if (!e.out[i]) continue;
    const hop = i === 2 ? 0 : 7 * Math.abs(Math.sin(p * Math.PI * 3)) * (p < 1 ? 1 : 0), jump = 26 * Math.sin(Math.PI * e.kick[i]);
    const far = i === 0 ? more : 0, from = [mix(HOME[i][0], DEEP[0], far), mix(HOME[i][1], DEEP[1], far)];
    s += at(mix(from[0], AWAY[i][0], p), mix(from[1], AWAY[i][1], p) - hop - jump, mix(i ? 0.8 : mix(0.95, 0.74, far), 1.15, p), thing(i, e, dark, nap * (1 - span(p, 0, 0.15))), leaves < 0.99 ? ` opacity="${o(leaves)}"` : "");
    if (i === 0 && e.kick[0] > 0.02) s += `<text class="open-meow" x="318" y="${r(322 - 6 * e.kick[0])}" opacity="${o(Math.sin(Math.PI * e.kick[0]) * 1.6)}">${words.meow}</text>`;
  }
  return `${s}<text class="open-caption" x="180" y="408">${e.line}</text>`;
}

const place = e => { const [, hour, , more] = e.is, night = hour * near(e.hour, 2), nap = hour * near(e.hour, 1); return more > 0.5 ? "more" : nap > 0.5 ? "nap" : night > 0.5 ? "lamp" : "eye"; };
const zone = a => a < 0.04 ? 0 : a < 0.5 ? 1 : 2;
const line = e => {
  const { lines } = words, here = place(e);
  if (e.is[2] > 0.5 && e.out.every(p => p === 1)) return lines.out;
  return [e.visits ? lines.shut : lines.knock, lines[here], lines[{ more: "deep", nap: "asleep", lamp: "awake", eye: "cat" }[here]]][zone(e.a)];
};
export const quiet = (a, is, more = {}) => {
  const e = { a, is, hour: 0, out: Array(3).fill(is[2] && a > 0.8 ? 1 : 0), kick: [0, 0, 0], did: 0, seen: 1, nap: false, visits: 1, ...more };
  return { ...e, line: e.line ?? line(e) };
};
export function drawDoor(id, e) {
  const night = e.is[1] * near(e.hour, 2);
  return `${night < 0.995 ? house(`${id}-day`, e, false) : ""}${night > 0.005 ? `<g data-theme="dark" opacity="${o(night)}">${house(`${id}-night`, e, true)}</g>` : ""}`;
}

/* The page ----------------------------------------------------------- */

function open(root) {
  const part = name => root.querySelector(`[data-mp-part="${name}"]`), [scene, range, main, touch] = ["scene", "range", "main", "touch"].map(part);
  let mask = 1, goal = AJAR, hour = 0, umbrellaOpen = 0, told = 1, wasOut = false, home = false, closed = false;
  const e = quiet(goal, answers(mask), { seen: 0.5 }), speed = { is: Array(7).fill(0), a: [0], hour: [0], did: [0] };
  const on = n => (mask >> n) & 1, allowed = () => on(2) && goal > 0.8;
  touch.innerHTML = words.things.map(label => `<button type="button" hidden><span class="mp-visually-hidden">${label}</span></button>`).join("");
  const buttons = [...touch.querySelectorAll("button")];

  // Nobody is shut out: while someone is outside, the door waits for them.
  const reach = () => e.out.some(p => p > 0) ? Math.max(goal, 0.82) : goal;
  function look() {
    if (e.a < 0.02 && goal < 0.02) closed = true;
    else if (closed && e.a > 0.05) { closed = false; e.seen = 0; e.visits++; if (on(1)) hour++; }
    if (e.a > 0.05 && !e.out[0]) { e.seen = Math.max(e.seen, span(e.a, 0.03, 0.5)); e.nap = place(e) === "nap"; }
  }
  function step(dt) {
    answers(mask).forEach((value, i) => { spring(e.is, speed.is, i, value, 90, 17, dt); e.is[i] = clamp(e.is[i], 0, 1); });
    const a = [e.a], h = [e.hour], did = [e.did];
    spring(a, speed.a, 0, reach(), 70, 14, dt); e.a = clamp(a[0], 0, 1);
    look();
    spring(h, speed.hour, 0, hour, 24, 9, dt); e.hour = h[0];
    spring(did, speed.did, 0, umbrellaOpen, 120, 13, dt); e.did = clamp(did[0], 0, 1);
    e.out.forEach((p, i) => {
      const go = allowed() && e.a > 0.8;
      if (go && (i === 0 || e.out[i - 1] > 0.35)) e.out[i] = Math.min(1, p + dt / 1.3); else if (!go) e.out[i] = Math.max(0, p - dt / 0.8);
      e.kick[i] = Math.max(0, e.kick[i] - dt / 0.7);
    });
    news();
  }
  function news() {
    e.line = line(e);
    const all = e.out.every(p => p === 1), none = e.out.every(p => p === 0), arrived = all && !wasOut, moved = Math.abs(e.a - goal) <= 0.02 && zone(e.a) !== told, said = [];
    if (wasOut && none) home = true;
    if (moved) {
      told = zone(e.a);
      const here = place({ ...e, hour, is: answers(mask) });
      said.push([words.shut, words.ajar[here], words.wide[here]][told]);
      if (!told && home) { said.push(words.came); home = false; }
      if (!told && on(5)) said.push(words.kept);
      if (told && fresh) { if (on(1)) said.push(words.hours[hourOf(hour)]); if (on(6)) said.push(words.known[Math.min(words.known.length, e.visits) - 1]); fresh = false; }
    }
    if (arrived) said.push(words.went);
    wasOut = all || (wasOut && !none);
    if (!said.length) return;
    if (!told) fresh = true;
    grown.say(said.filter(Boolean).join(" ")); show();
  }
  let fresh = false;
  const settled = (value, target, pace) => Math.abs(value - target) < 0.003 && Math.abs(pace) < 0.02;
  const still = () => settled(e.a, reach(), speed.a[0]) && reach() === goal && settled(e.hour, hour, speed.hour[0]) && settled(e.did, umbrellaOpen, speed.did[0]) && e.kick.every(k => k === 0) && e.out.every(p => p === (allowed() ? 1 : 0)) && e.is.every((value, i) => settled(value, on(i), speed.is[i]));
  function rest() {
    e.is = answers(mask); e.a = goal; look(); e.hour = hour; e.did = umbrellaOpen; e.kick = [0, 0, 0]; e.out = Array(3).fill(allowed() ? 1 : 0);
    if (goal > 0.05 && !e.out[0]) e.nap = place(e) === "nap";
    for (const name of ["is", "a", "hour", "did"]) speed[name].fill(0);
    news();
  }
  const loop = motion({ step, still, rest, paint: () => { scene.innerHTML = drawDoor("open-now", e); }, after: () => { show(); grown.grow(); } });
  const grown = universe(root, {
    words, here: mask, parents: [[0, null], [1, 0], [2, 0], [16, 0]],
    thumb: version => drawDoor(`open-${version}`, quiet(version & 4 ? 0.9 : version & 32 ? 0.24 : version & 1 ? 0.42 : 0.8, answers(version), { hour: version & 2 ? Math.max(hour, 2) : 0, visits: e.visits })),
    change(version) { mask = version; if (!on(0) && goal > 0 && goal < 1) goal = 1; range.value = goal * 100; show(); loop.wake(); },
  });
  function show() {
    const where = zone(goal);
    main.textContent = where === 2 ? words.buttons.close : where === 0 && on(0) ? words.buttons.peek : words.buttons.open;
    range.setAttribute("aria-valuetext", words.value[where]);
    buttons.forEach((button, i) => { button.hidden = !(on(2) && e.out[i] === 1 && goal > 0.8); button.style.cssText = `left:${r(AWAY[i][0] / 3.6)}%;top:${r((AWAY[i][1] - 20) / 4.2)}%`; });
    buttons[1].setAttribute("aria-pressed", String(!!umbrellaOpen));
  }
  function move(to) { goal = to; if (!on(0)) goal = to > 0.5 ? 1 : 0; range.value = goal * 100; show(); loop.wake(); }
  range.addEventListener("input", () => { if (on(0)) { goal = range.value / 100; show(); loop.wake(); } });
  // A door with nowhere to stop goes all the way, whichever way it was pushed.
  range.addEventListener("change", () => { if (!on(0)) move(goal > 0.5 ? 0 : 1); });
  main.addEventListener("click", () => move([on(0) ? AJAR : 1, 1, 0][zone(goal)]));
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    if (i === 1) umbrellaOpen = 1 - umbrellaOpen; else e.kick[i] = 1;
    grown.say(i === 1 && !umbrellaOpen ? words.undid : words.did[i]); show(); loop.wake();
  }));
  root.querySelectorAll("[hidden]").forEach(node => { if (!touch.contains(node)) node.hidden = false; });
  range.value = goal * 100; show();
  scene.innerHTML = drawDoor("open-now", e); grown.grow();
}

const root = globalThis.document?.querySelector("#open");
if (root) open(root);
