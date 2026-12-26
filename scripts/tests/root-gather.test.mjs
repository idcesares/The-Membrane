import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { answers, stamp } from "../../examples/root.mjs";
import { drawGather, perch, quiet, words } from "../../examples/root-gather.mjs";

const read = svg => [...svg.matchAll(/class="gather-word"[^>]*>([^<]*)</g)].map(match => match[1]);

test("the HTML ships the same first distance the module draws", async () => {
  const page = (await readFile(new URL("../../examples/root-gather.html", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
  assert.equal(page.match(/data-mp-part="scene"[^>]*>(.*?)<\/svg>/s)[1], drawGather(quiet(1, answers(1))));
});

test("all 128 distances draw, from together to apart", () => {
  const drawings = new Set();
  for (let mask = 0; mask < 128; mask++) {
    const steps = [0, 0.1, 0.25, 0.5, 0.8, 1].map(d => {
      const e = quiet(d, answers(mask));
      for (const state of [e, { ...e, is: e.is.map(value => value * 0.6), sides: [1, 1, 1, 1, 1, 1], birds: [30, 90, 180, 200, 280, 330], hop: [20, 3, 0, 0, 1, 9], shy: 0.5, fall: 1.37 }]) {
        const svg = drawGather(state);
        assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `distance ${mask} at ${d}`);
        assert.equal(svg.split(/<g\b/).length, svg.split("</g>").length, `distance ${mask} closes every group`);
        assert.doesNotMatch(stamp(svg), /<text/);
      }
      return drawGather(e);
    });
    drawings.add(steps.join(""));
  }
  assert.equal(drawings.size, 128, "every distance looks different from the others");
});

test("two words become one only when they are together", () => {
  assert.deepEqual(read(drawGather(quiet(1, answers(1)))), words.names.slice(0, 2));
  assert.deepEqual(read(drawGather(quiet(0.2, answers(1)))), words.names.slice(0, 2));
  assert.deepEqual(read(drawGather(quiet(0, answers(1)))), [words.joined]);
  assert.deepEqual(read(drawGather(quiet(0, answers(0)))), [words.beside]);
  assert.deepEqual(read(drawGather(quiet(1, answers(2)))), words.names);
});

test("the gap inside a group is always smaller than the gap around it", () => {
  for (const sides of [[0, 0, 0, 1, 1, 1], [0, 1, 1, 1, 1, 1], [0, 1, 0, 1, 0, 0], [0, 0, 0, 0, 0, 1]]) {
    const xs = perch(sides, 1), groups = [0, 1].map(side => xs.filter((_, i) => sides[i] === side).sort((a, b) => a - b));
    const inside = groups.flatMap(group => group.slice(1).map((x, i) => x - group[i])), around = groups[1][0] - groups[0].at(-1);
    assert.ok(Math.max(...inside) < around, sides.join(""));
    const together = perch(sides, 0).sort((a, b) => a - b);
    assert.equal(new Set(together.slice(1).map((x, i) => Math.round(x - together[i]))).size, 1, "together, nobody is on a side");
  }
});
