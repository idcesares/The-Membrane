import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

const url = "/examples/osmosis.html";
const part = (page, name) => page.locator(`#osmosis [data-mp-part="${name}"]`);
const question = (page, name) => page.locator("#osmosis").getByRole("button", { name });
// The pill is the label. The radio fills it from behind, so a finger lands on the label.
const material = (page, name) => page.locator("#osmosis .mp-choice", { hasText: name });
const threads = page => part(page, "over").locator(".osmosis-thread");
const own = fileURLToPath(new URL("../showcase/assets/isaac-portrait.webp", import.meta.url));

test("without JavaScript the two photographs are there, whole", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(url);
  for (const name of ["photo-a", "photo-b"]) {
    await expect(part(page, name)).toBeVisible();
    const { width, height } = await part(page, name).boundingBox();
    expect(width / height).toBeCloseTo(575 / 1024, 1);
  }
  await expect(page.locator("#osmosis button:visible, #osmosis input:visible")).toHaveCount(0);
  await page.close();
});

test.describe("with reduced motion everything crosses at once", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.setViewportSize({ width: 360, height: 900 });
    await page.goto(url);
    await expect(part(page, "range")).toHaveValue("100");
  });

  test("colors cross, and the account agrees with the drawing", async ({ page }) => {
    await expect(part(page, "through")).toHaveText(/^\d+ threads?, one for each pair of similar colors/);
    const said = await part(page, "through").textContent(), n = Number(said.match(/^(\d+) threads?, one for each pair of similar colors/)[1]);
    expect(n).toBeGreaterThan(5);
    await expect(threads(page)).toHaveCount(n);
    await expect(part(page, "in")).toHaveText("Two photographs, read as 2304 and 2304 points of color.");
  });

  test("the photographs keep their proportions and stay whole", async ({ page }) => {
    for (const portrait of [false, true]) {
      if (portrait) await question(page, "Portrait of Isaac").nth(1).click();
      for (const name of ["photo-a", "photo-b"]) {
        const [shown, real] = await part(page, name).evaluate(async image => { await image.decode(); const box = image.getBoundingClientRect(); return [box.width / box.height, image.naturalWidth / image.naturalHeight]; });
        expect(shown).toBeCloseTo(real, 1);
      }
    }
  });

  test("one button separates them and lets them cross again", async ({ page }) => {
    const main = part(page, "main");
    await main.focus();
    await page.keyboard.press("Enter");
    await expect(part(page, "status")).toHaveText("Each on its own side. What had crossed went back.");
    await expect(threads(page)).toHaveCount(0);
    await expect(main).toHaveText("Let them cross");
    await page.keyboard.press("Enter");
    await expect(part(page, "status")).toHaveText(/threads of color cross\.$/);
    await expect(main).toHaveText("Separate them");
    await expect(main).toBeFocused();
  });

  test("the slider moves the same crossing", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "How far one photograph crosses into the other" });
    await expect(slider).toHaveAttribute("aria-valuetext", "everything has crossed");
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveAttribute("aria-valuetext", "each on its own side");
    await slider.fill("40");
    await expect(slider).toHaveAttribute("aria-valuetext", "40 percent across");
  });

  test("a photograph answers a finger and a key", async ({ page }) => {
    const first = page.getByRole("button", { name: "Call a color from the first photograph" });
    const box = await first.boundingBox();
    await first.click({ position: { x: box.width / 2, y: 8 } });
    await expect(part(page, "status")).toHaveText(/^You called .*(white|gray|blue|teal).*it crossed\.$/);
    await first.press("Enter");
    await expect(part(page, "status")).toHaveText(/^You called /);
    await expect(first).toBeFocused();
    await question(page, "Show every thread").click();
    await expect(question(page, "Show every thread")).toBeHidden();
    await expect(part(page, "main")).toBeFocused();
  });

  test("questions change what crosses", async ({ page }) => {
    const color = question(page, "color crossed over?");
    await color.click();
    await expect(color).toHaveAttribute("aria-pressed", "false");
    await expect(threads(page)).toHaveCount(0);
    await expect(part(page, "through")).toHaveText("Nothing for now. The threads are put away.");
    await question(page, "the relief went on across?").click();
    await expect(part(page, "over").locator(".osmosis-relief")).toHaveCount(7);
    await question(page, "light pushed the membrane?").click();
    await expect(part(page, "over").locator(".osmosis-seam")).toHaveCount(1);
  });

  test("someone’s own photograph takes a side, and a file that isn’t one says so", async ({ page }) => {
    const file = page.getByLabel("Your photo, on the other");
    await file.setInputFiles(own);
    await expect(part(page, "status")).toHaveText(/^Your photograph is in\. /);
    await expect(part(page, "photo-b")).toHaveAttribute("src", /^data:image\/webp/);
    await expect(part(page, "photo-b")).toHaveAttribute("alt", "The photograph you chose.");
    await file.setInputFiles({ name: "not-a-photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from("hello") });
    await expect(part(page, "status")).toHaveText("That photograph didn’t open. Try a JPG, PNG or WebP.");
    await expect(part(page, "photo-b")).toHaveAttribute("src", /^data:image\/webp/);
    // Focus stays on the input, and nothing of the browser’s own control shows or widens the page.
    await file.focus();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("the same engine crosses two words", async ({ page }) => {
    await material(page, "Two words").click();
    await expect(page.getByRole("radio", { name: "Two words" })).toBeChecked();
    await expect(part(page, "through")).toHaveText(/^6 letters that both have: /);
    await expect(part(page, "stay")).toHaveText("Nobody. Everything found a match.");
    await question(page, "sky and moon").click();
    await expect(part(page, "status")).toHaveText("No letter in common. They touch, and nothing crosses.");
    await question(page, "membrana e lembrança").click();
    await expect(part(page, "word-b")).toHaveAttribute("lang", "pt-BR");
    await page.getByRole("textbox", { name: "On one side" }).fill("river");
    await page.getByRole("textbox", { name: "On the other" }).fill("rain");
    await expect(part(page, "through")).toHaveText("2 letters that both have: r and i.");
    await expect(part(page, "word-b")).not.toHaveAttribute("lang", /./);
  });

  test("everything that can be pressed keeps its target at 200% text", async ({ page }) => {
    for (const name of ["Two photographs", "Two words"]) {
      await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
      await material(page, name).click();
      const controls = page.locator("#osmosis button:visible, #osmosis label.osmosis-pick:visible");
      expect(await controls.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()).filter(box => box.width < 44 || box.height < 44).length)).toBe(0);
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      const cut = await controls.evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent.trim()));
      expect(cut).toEqual([]);
    }
  });
});

test("a photograph that comes back empty is read again", async ({ page }) => {
  // Safari sometimes paints nothing the first time it draws a decoded image.
  await page.addInitScript(() => {
    const real = CanvasRenderingContext2D.prototype.getImageData; let empty = 3;
    CanvasRenderingContext2D.prototype.getImageData = function (x, y, w, h) { return empty-- > 0 ? new ImageData(w, h) : real.call(this, x, y, w, h); };
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  await expect(part(page, "through")).toHaveText(/^\d+ threads, one for each pair of similar colors/);
});

test("the passage can be pulled by hand, and then everything rests", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  await expect(part(page, "range")).toHaveValue("100", { timeout: 15000 });
  const hand = part(page, "hand");
  await hand.scrollIntoViewIfNeeded();
  const box = await hand.boundingBox(), y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.9, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, y, { steps: 8 });
  await page.mouse.up();
  await expect(part(page, "status")).toHaveText("You stopped them halfway.");
  await expect(part(page, "main")).toHaveText("Let them cross");
  const drawing = part(page, "over"), before = await drawing.innerHTML();
  await page.waitForTimeout(400);
  expect(await drawing.innerHTML()).toBe(before);
});

test("the film waits for a press, and brings captions and a copy to keep", async ({ page, request }) => {
  await page.goto(url);
  const film = page.locator(".osmosis-film video");
  expect(await film.evaluate(v => v.controls && v.paused && !v.autoplay && !v.loop && v.preload === "none")).toBe(true);
  await expect(page.locator(`a[download][href="${await film.getAttribute("src")}"]`)).toBeVisible();
  for (const address of await film.evaluate(v => [v.src, v.poster])) {
    expect((await request.head(address)).ok(), address).toBe(true);
  }
  for (const lang of ["en", "pt-BR"]) {
    const track = await request.get(await film.locator(`track[srclang="${lang}"]`).evaluate(el => el.src));
    expect(await track.text()).toMatch(/^WEBVTT[\s\S]+-->/);
  }
});
