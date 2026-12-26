import assert from "node:assert/strict";
import test from "node:test";
import { cross, draw, layout, named, partner, readPhoto, readWord, seat } from "../../examples/osmosis.mjs";

// Small photographs made here: vertical bands of flat color over a light-to-dark fall.
const photo = (w, h, bands) => {
  const pixels = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) bands[Math.floor(i / w * bands.length)].forEach((c, k) => { pixels[(y * w + i) * 3 + k] = Math.round(c * (1 - y / h * 0.5)); });
  return readPhoto(pixels, w, h);
};
const red = [190, 40, 40], blue = [60, 110, 190], sand = [225, 205, 170], green = [70, 140, 60];
const one = photo(36, 64, [red, sand, blue]), two = photo(64, 48, [sand, red, green]), W = 640;
const scene = (a, b, is, at, W = 640) => { const L = layout(W, a.w / a.h, b.w / b.h, a.kind === "word"); const x = cross(a, b); if (a.kind === "word") { [a, b].forEach(m => m.cells.forEach((p, i) => { p.v = (i + 1) / (m.cells.length + 1); })); seat(x, W); } return draw("t", a, b, x, L, { is, at }); };

test("what both photographs have crosses, and what only one has waits", () => {
  const { pairs, left } = cross(one, two);
  assert.ok(pairs.length > 0);
  assert.ok(left[0].some(p => named(p.c).includes("blue")), "the blue is only in the first");
  assert.ok(left[1].some(p => named(p.c).includes("green")), "the green is only in the second");
  assert.ok(!left.flat().some(p => named(p.c) === "red"), "the red is in both");
  assert.equal(partner(left[0].find(p => named(p.c).includes("blue")), two, []), null);
  assert.equal(cross(one, one).left.flat().length, 0, "a photograph finds everything in itself");
});

test("the same pair always makes the same drawing", () => {
  const again = [photo(36, 64, [red, sand, blue]), photo(64, 48, [sand, red, green])];
  for (const is of [[1, 0, 0, 1, 0], [1, 1, 1, 1, 1]]) assert.deepEqual(scene(one, two, is, 1), scene(...again, is, 1));
});

test("every combination draws, on a phone and on a wide page, at every step", () => {
  for (const [a, b] of [[one, two], [two, one], [one, one], [readWord("listen"), readWord("silent")], [readWord("sky"), readWord("moon")]])
    for (let mask = 0; mask < 32; mask++) for (const at of [0, 0.3, 1]) for (const width of [320, 1100]) {
      const { under, over } = scene(a, b, [0, 1, 2, 3, 4].map(i => mask >> i & 1), at, width);
      assert.doesNotMatch(under + over, /NaN|undefined|Infinity/, `combination ${mask} at ${at}, ${width}px`);
      if (at === 0) assert.doesNotMatch(over, /osmosis-thread/, "nothing has crossed yet");
    }
});

test("the photographs keep their proportions and never overlap", () => {
  for (const width of [320, 700, 1100]) for (const [ra, rb] of [[0.56, 0.56], [0.56, 1.3], [1.5, 1.5], [3, 0.3]]) {
    const { A, B, S, H, W: across } = layout(width, ra, rb, false);
    assert.ok(Math.abs(A.w / A.h - ra) < 0.001 && Math.abs(B.w / B.h - rb) < 0.001);
    assert.ok(A.x + A.w <= B.x || A.y + A.h <= B.y, "they stay apart");
    assert.ok([A, B, S].every(R => R.x >= 0 && R.y >= 0 && R.x + R.w <= across + 0.01 && R.y + R.h <= H + 0.01), `${width}: inside the page`);
  }
});

test("two words share their letters, accents included, and keep the others", () => {
  const letters = (a, b) => { const x = cross(readWord(a), readWord(b)); return [x.pairs.length, x.left.map(side => side.map(p => p.ch).join(""))]; };
  assert.deepEqual(letters("listen", "silent"), [6, ["", ""]]);
  assert.deepEqual(letters("membrana", "lembrança"), [7, ["m", "lç"]]);
  assert.deepEqual(letters("sky", "moon"), [0, ["sky", "moon"]]);
  assert.deepEqual(letters("Céu", "ecu"), [3, ["", ""]]);
  assert.doesNotMatch(scene(readWord("a<b"), readWord("<a>"), [1, 0, 0, 1, 1], 1).over, /<text[^>]*><</);
});

test("letters that meet in the middle leave room to be read", () => {
  const a = readWord("listen"), b = readWord("silent"), x = cross(a, b);
  [a, b].forEach(m => m.cells.forEach((p, i) => { p.v = (i + 1) / 7; }));
  const at = seat(x, W).pairs.map(q => q.m).sort((p, q) => p - q);
  assert.ok(at.slice(1).every((m, i) => m - at[i] > 0.05));
});
