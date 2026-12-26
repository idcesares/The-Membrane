// The page around the engine. Photographs stay whole <img> elements; the drawing is SVG over the passage between them.
import { cross, draw, layout, named, partner, readPhoto, readWord, seat } from "./osmosis.mjs";

const root = document.querySelector("#osmosis"), $ = name => root.querySelector(`[data-mp-part="${name}"]`), all = query => [...root.querySelectorAll(query)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const stage = $("stage"), under = $("under"), over = $("over"), range = $("range"), hand = $("hand"), status = $("status"), main = $("main"), clear = $("clear");
const photos = [$("photo-a"), $("photo-b")], touch = [$("touch-a"), $("touch-b")], spans = [$("word-a"), $("word-b")], inputs = [$("in-a"), $("in-b")];
const list = new Intl.ListFormat("en-GB"), count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const library = {};
const state = { mode: "photo", at: 0, goal: 1, is: [1, 0, 0, 1, 0], want: [1, 0, 0, 1, 0], pick: ["awning", "stones"], words: inputs.map(input => input.value), lang: null, brought: [], next: [0, 0] };
let a, b, x, L, frame = 0, last = 0, said = "";

const word = () => state.mode === "word";
const say = text => { if (text !== said) status.textContent = said = text; };

// Read a photograph here, on this device: a small copy with 64 points along its longer side. The original is never changed.
async function read(image, tries = 20) {
  let w = image.naturalWidth, h = image.naturalHeight, source = image;
  const scale = 64 / Math.max(w, h), W = Math.max(1, Math.round(w * scale)), H = Math.max(1, Math.round(h * scale));
  const sheet = (width, height) => { const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height; const pen = canvas.getContext("2d", { willReadFrequently: true }); pen.drawImage(source, 0, 0, width, height); return [canvas, pen]; };
  while (w > W * 2 || h > H * 2) { w = Math.max(W, Math.ceil(w / 2)); h = Math.max(H, Math.ceil(h / 2)); [source] = sheet(w, h); }
  const data = sheet(W, H)[1].getImageData(0, 0, W, H).data, pixels = new Uint8Array(W * H * 3);
  // Safari can say an image is decoded and still paint nothing the first time. An empty sheet is not a black photograph: look again.
  if (tries && data.every((value, i) => i % 4 !== 3 || !value)) { await new Promise(done => setTimeout(done, 50)); return read(image, tries - 1); }
  // Whatever is transparent shows the white of paper.
  for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) pixels[i * 3 + k] = Math.round(255 + (data[i * 4 + k] - 255) * data[i * 4 + 3] / 255);
  return { src: image.src, alt: image.dataset.mpAlt || image.alt, ratio: image.naturalWidth / image.naturalHeight, material: readPhoto(pixels, W, H) };
}

// Where each letter falls, measured in the page's own typeface.
const pen = document.createElement("canvas").getContext("2d");
function typeset(m, W, row) {
  const family = getComputedStyle(spans[0]).fontFamily, unit = text => { pen.font = `400 100px ${family}`; return pen.measureText(text).width / 100; };
  const letters = m.cells.map(p => p.ch), wide = unit(m.text) || 1;
  m.size = Math.min(row * 0.62, W * 0.92 / wide); m.x0 = (W - wide * m.size) / 2;
  m.cells.forEach((p, i) => { p.v = (m.x0 + (unit(letters.slice(0, i).join("")) + unit(letters.slice(0, i + 1).join(""))) / 2 * m.size) / W; });
}

function place() {
  stage.dataset.material = state.mode; stage.dataset.ready = "";
  const W = Math.max(240, Math.round(stage.clientWidth)), ratios = word() ? [1, 1] : state.pick.map(key => library[key].ratio);
  L = layout(W, ...ratios, word());
  stage.style.height = `${L.H}px`;
  for (const svg of [under, over]) svg.setAttribute("viewBox", `0 0 ${W} ${L.H}`);
  const box = (node, { x: left, y: top, w, h }) => Object.assign(node.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });
  [L.A, L.B].forEach((R, i) => { box(photos[i], R); box(touch[i], R); photos[i].hidden = touch[i].hidden = word(); spans[i].hidden = !word(); });
  box(hand, L.S);
  if (!word()) return;
  [[a, L.A], [b, L.B]].forEach(([m, R], i) => { typeset(m, W, R.h); spans[i].textContent = m.text; Object.assign(spans[i].style, { left: `${m.x0}px`, top: `${R.y}px`, fontSize: `${m.size}px`, lineHeight: `${R.h}px` }); state.lang ? spans[i].lang = state.lang : spans[i].removeAttribute("lang"); });
  seat(x, W);
}
function paint() {
  const drawing = draw("osmosis", a, b, x, L, state, state.brought);
  under.innerHTML = drawing.under; over.innerHTML = drawing.over;
  const value = Math.round(state.at * 100); range.value = value;
  range.setAttribute("aria-valuetext", value <= 1 ? "each on its own side" : value >= 99 ? "everything has crossed" : `${value} percent across`);
}

// It moves until it arrives, and then it rests.
const settled = () => state.at === state.goal && state.is.every((v, i) => v === state.want[i]) && state.brought.every(q => q.t === 1);
const halt = () => { cancelAnimationFrame(frame); frame = 0; };
function go() {
  if (calm.matches || document.hidden) { halt(); state.at = state.goal; state.is = [...state.want]; state.brought.forEach(q => { q.t = 1; }); paint(); return; }
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
}
function step(now) {
  const time = Math.min(50, Math.max(0, now - last)), toward = (v, goal, ms) => Math.abs(goal - v) <= time / ms ? goal : v + Math.sign(goal - v) * time / ms;
  last = now; frame = 0;
  state.at = toward(state.at, state.goal, 2600); state.is = state.is.map((v, i) => toward(v, state.want[i], 450)); state.brought.forEach(q => { q.t = toward(q.t, 1, 900); });
  paint(); if (!settled()) frame = requestAnimationFrame(step);
}
document.addEventListener("visibilitychange", () => { if (document.hidden && frame) go(); });
calm.addEventListener("change", go);

// What the engine did, in words.
const colors = points => { const by = {}; points.forEach(p => { const name = named(p.c); by[name] = (by[name] || 0) + p.weight; }); const names = Object.entries(by).sort((m, n) => n[1] - m[1]).map(([name]) => name); return names.length > 3 ? list.format([...names.slice(0, 3), "others"]) : list.format(names); };
const letters = points => list.format(points.map(p => p.ch));
function tell() {
  const left = x.left.flat(), n = x.pairs.length;
  $("in").textContent = word() ? `The words “${a.text}” and “${b.text}”, letter by letter.` : `Two photographs, read as ${a.cells.length} and ${b.cells.length} points of color.`;
  $("through").textContent = !state.want[0] ? "Nothing for now. The threads are put away." : word() ? n ? `${count(n, "letter", "letters")} that both have: ${letters([...x.pairs].sort((p, q) => p.m - q.m).map(q => q.a))}.` : "Nothing. They have no letter in common." : n ? `${count(n, "thread", "threads")}, one for each pair of similar colors: ${colors(x.pairs.map(q => q.a))}.` : "Nothing. They have no similar colors.";
  $("stay").textContent = !left.length ? "Nobody. Everything found a match." : word() ? `${count(left.length, "letter", "letters")} without a match: ${letters(left)}.` : `${count(left.length, "color", "colors")} without a match: ${colors(left)}.`;
  $("same").textContent = `${word() ? "The words" : "The photographs, whole"}. The same pair always makes the same drawing.`;
}
const sum = () => { const n = state.want[0] ? x.pairs.length : 0; return !n ? word() && state.want[0] ? "No letter in common. They touch, and nothing crosses." : "No thread is crossing now." : word() ? `${count(n, "letter crosses", "letters cross")}.` : `${count(n, "thread of color crosses", "threads of color cross")}.`; };
const label = () => { main.textContent = state.goal >= 0.99 ? "Separate them" : "Let them cross"; clear.hidden = !state.brought.length; };

function load(from = 0) {
  if (word()) [a, b] = state.words.map(readWord);
  else { [a, b] = state.pick.map(key => library[key].material); state.pick.forEach((key, i) => { if (photos[i].src !== library[key].src) photos[i].src = library[key].src; photos[i].alt = library[key].alt; }); }
  x = cross(a, b); state.brought = []; state.next = [0, 0]; state.goal = 1; state.at = from;
  all("[data-mp-for]").forEach(node => { node.hidden = node.dataset.mpFor !== state.mode; });
  all("[data-mp-photo]").forEach(node => node.setAttribute("aria-pressed", String(state.pick[node.dataset.mpSide] === node.dataset.mpPhoto)));
  all("[data-mp-file]").forEach(node => node.parentElement.toggleAttribute("data-chosen", state.pick[node.dataset.mpFile].startsWith("own")));
  range.setAttribute("aria-label", word() ? "How far one word crosses into the other" : "How far one photograph crosses into the other");
  place(); tell(); label(); paint(); go();
}

// Press a photograph and the color under the finger goes looking for its match. By keyboard, each press calls the next color.
touch.forEach((button, side) => button.addEventListener("click", event => {
  const mine = side ? b : a, other = side ? a : b, R = button.getBoundingClientRect(), at = (from, size, n) => Math.min(n - 1, Math.max(0, Math.floor(from / size * n)));
  const p = event.detail && R.width ? mine.cells[at(event.clientY - R.top, R.height, mine.h) * mine.w + at(event.clientX - R.left, R.width, mine.w)] : mine.picks[state.next[side]++ % mine.picks.length];
  const q = partner(p, other, []), name = named(p.c);
  state.brought = [...state.brought, q ? { a: side ? q : p, b: side ? p : q, side, t: 0 } : { a: p, side, t: 0 }].slice(-6);
  say(q ? `You called ${name}. The other photograph has one like it, and it crossed.` : `You called ${name}. The other photograph has nothing like it, and it stopped in the middle.`);
  label(); go();
}));
clear.addEventListener("click", () => { state.brought = []; label(); paint(); say(sum()); main.focus(); });
main.addEventListener("click", () => { state.goal = state.goal >= 0.99 ? 0 : 1; label(); say(state.goal ? sum() : "Each on its own side. What had crossed went back."); go(); });
$("swap").addEventListener("click", () => { if (word()) { state.words.reverse(); inputs.forEach((input, i) => { input.value = state.words[i]; }); } else state.pick.reverse(); load(); say(`They changed places. ${sum()}`); });

// By hand or by keyboard, the passage can stop anywhere.
const scrub = value => { halt(); state.at = state.goal = Math.min(1, Math.max(0, value)); state.is = [...state.want]; state.brought.forEach(q => { q.t = 1; }); paint(); label(); };
range.addEventListener("input", () => scrub(range.value / 100));
let held = null;
hand.addEventListener("pointerdown", event => { if (event.button) return; held = { x: event.clientX, at: state.at, moved: false }; hand.setPointerCapture(event.pointerId); });
hand.addEventListener("pointermove", event => { if (!held) return; const by = event.clientX - held.x; if (Math.abs(by) > 4) held.moved = true; if (held.moved) scrub(held.at + by / Math.max(120, hand.clientWidth * 0.8)); });
hand.addEventListener("lostpointercapture", () => { if (held?.moved) say(state.at >= 0.99 ? sum() : state.at <= 0.01 ? "Each on its own side." : "You stopped them halfway."); held = null; });

all("[data-mp-ask]").forEach(button => button.addEventListener("click", () => {
  const i = Number(button.dataset.mpAsk), on = state.want[i] ? 0 : 1; state.want[i] = on;
  all(`[data-mp-ask="${i}"]`).forEach(twin => twin.setAttribute("aria-pressed", String(Boolean(on))));
  if (on && state.goal < 0.5) state.goal = 1;
  label(); tell(); say(on ? button.dataset.mpOn : button.dataset.mpOff); go();
}));
all('[name="osmosis-material"]').forEach(radio => radio.addEventListener("change", () => { state.mode = radio.value; load(); say(sum()); }));
all("[data-mp-photo]").forEach(button => button.addEventListener("click", () => { state.pick[button.dataset.mpSide] = button.dataset.mpPhoto; load(); say(`${state.pick[0] === state.pick[1] ? "The same photograph on both sides. " : ""}${sum()}`); }));
inputs.forEach((input, i) => input.addEventListener("input", () => { const text = input.value.trim(); if (!text) return; state.words[i] = text; state.lang = null; load(calm.matches ? 1 : Math.min(state.at, 0.35)); say(sum()); }));
all("[data-mp-words]").forEach(button => button.addEventListener("click", () => { state.words = button.dataset.mpWords.split("|"); state.lang = button.lang || null; inputs.forEach((input, i) => { input.value = state.words[i]; }); load(); say(sum()); }));

// Someone's own photograph is read on their device. Nothing is sent.
all("[data-mp-file]").forEach(input => input.addEventListener("change", async () => {
  const [file] = input.files, side = Number(input.dataset.mpFile); input.value = "";
  if (!file) return;
  try {
    const image = new Image(); image.dataset.mpAlt = "The photograph you chose.";
    image.src = await new Promise((done, fail) => { const reader = new FileReader(); reader.onload = () => done(reader.result); reader.onerror = fail; reader.readAsDataURL(file); });
    await image.decode();
    const key = `own-${side}`; library[key] = await read(image); state.pick[side] = key; load(); say(`Your photograph is in. ${sum()}`);
  } catch { say("That photograph didn’t open. Try a JPG, PNG or WebP."); }
}));

const thumbs = all('[data-mp-side="0"] img');
Promise.all(thumbs.map(async image => { await image.decode(); library[image.parentElement.dataset.mpPhoto] = await read(image); })).then(() => {
  // A browser may restore the choice from an earlier visit.
  state.mode = root.querySelector('[name="osmosis-material"]:checked')?.value || "photo";
  all("[data-mp-js]").forEach(node => { node.hidden = false; });
  load();
  let width = stage.clientWidth;
  document.fonts.ready.then(() => { if (word()) { place(); paint(); } });
  new ResizeObserver(() => { if (stage.clientWidth !== width) { width = stage.clientWidth; place(); paint(); } }).observe(stage);
});
