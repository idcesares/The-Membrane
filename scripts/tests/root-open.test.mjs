import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { answers, stamp } from "../../examples/root.mjs";
import { drawDoor, quiet, words } from "../../examples/root-open.mjs";

const captions = Object.values(words.lines);

test("the HTML ships the same first door the module draws", async () => {
  const page = (await readFile(new URL("../../examples/root-open.html", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
  assert.equal(page.match(/data-mp-part="scene"[^>]*>(.*?)<\/svg>/s)[1], drawDoor("open-first", quiet(0.3, answers(1), { seen: 0.5 })));
});

test("all 128 doors draw, at every opening and hour", () => {
  const drawings = new Set();
  for (let mask = 0; mask < 128; mask++) {
    const openings = [0, 0.12, 0.3, 0.6, 1].map(a => {
      const e = quiet(a, answers(mask), { hour: 2, visits: 3 });
      for (const state of [e, { ...e, is: e.is.map(value => value * 0.6), hour: 1.4, out: [0.8, 0.4, 0.1], kick: [0.5, 0, 0.9], did: 0.5, seen: 0.4, nap: true }]) {
        const svg = drawDoor("v", state);
        assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `door ${mask} at ${a}`);
        assert.equal(svg.split(/<g\b/).length, svg.split("</g>").length, `door ${mask} closes every group`);
        const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
        assert.equal(new Set(ids).size, ids.length, `door ${mask} repeats no id`);
        assert.ok(captions.includes(svg.match(/class="open-caption"[^>]*>([^<]*)</)[1]));
        assert.doesNotMatch(stamp(svg), /<text/);
      }
      return drawDoor("v", e);
    });
    drawings.add(openings.join(""));
  }
  assert.equal(drawings.size, 128, "every door looks different from the others");
});

test("a closed door never shows who is inside", () => {
  for (let mask = 0; mask < 128; mask++) for (const hour of [0, 1, 2]) {
    const svg = drawDoor("v", quiet(0, answers(mask), { hour, visits: 2 }));
    assert.doesNotMatch(svg, /open-cat|open-eyes|open-room|open-beam/, `door ${mask}`);
    assert.match(svg, new RegExp(words.lines.shut));
  }
});

test("the doormat only knows people who have been here before", () => {
  const mat = visits => drawDoor("v", quiet(0, answers(64), { visits })).match(/open-mat-text"[^>]*>([^<]*)</)[1];
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(mat), [words.mat[0], ...words.mat, words.mat[3]]);
});
