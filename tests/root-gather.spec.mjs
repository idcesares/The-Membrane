import { expect, test } from "@playwright/test";

const url = "/examples/root-gather.html";
const part = (page, name) => page.locator(`#gather [data-mp-part="${name}"]`);
const question = (page, name) => part(page, "questions").getByRole("button", { name });
const written = page => part(page, "scene").locator(".gather-word");
const umbrella = "Together they became something else: an umbrella.", apart = "Apart, they are two: a guard and the rain.";

test("without JavaScript the two are apart and nothing pretends to work", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(url);
  await expect(written(page)).toHaveText(["guarda", "chuva"]);
  await expect(page.locator("#gather button:visible, #gather input:visible")).toHaveCount(0);
  await page.close();
});

test.describe("with reduced motion the distance is crossed at once", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.setViewportSize({ width: 360, height: 900 });
    await page.goto(url);
  });

  test("one button brings them together and moves them apart", async ({ page }) => {
    const main = part(page, "main");
    await main.focus();
    await page.keyboard.press("Enter");
    await expect(part(page, "status")).toHaveText(umbrella);
    await expect(written(page)).toHaveText(["guarda-chuva"]);
    await expect(main).toHaveText("Move apart");
    await page.keyboard.press("Enter");
    await expect(part(page, "status")).toHaveText(apart);
    await expect(main).toHaveText("Bring together");
    await expect(main).toBeFocused();
  });

  test("the slider crosses the same distance", async ({ page }) => {
    const distance = page.getByRole("slider", { name: "Distance between the guard and the rain" });
    await expect(distance).toHaveAttribute("aria-valuetext", "apart");
    await distance.focus();
    await page.keyboard.press("Home");
    await expect(distance).toHaveAttribute("aria-valuetext", "together");
    await expect(part(page, "status")).toHaveText(umbrella);
    await distance.fill("40");
    await expect(distance).toHaveAttribute("aria-valuetext", "close");
    await expect(part(page, "status")).toHaveText("Closer, one begins to change the other.");
  });

  test("being close doesn’t have to change anything", async ({ page }) => {
    await question(page, "changed what things are?").click();
    await part(page, "main").click();
    await expect(part(page, "status")).toHaveText("Together, and each is still what it was. The guard got wet.");
    await expect(written(page)).toHaveText(["guarda na chuva"]);
  });

  test("close enough, and they do the rest", async ({ page }) => {
    await question(page, "pulled one toward the other?").click();
    await part(page, "range").fill("50");
    await expect(part(page, "status")).toHaveText(`${umbrella} Coming close was enough.`);
    await expect(part(page, "range")).toHaveValue("0");
  });

  test("a bird changes sides, and focus stays when a group empties", async ({ page }) => {
    await question(page, "said who is with whom?").click();
    const right = page.getByRole("button", { name: "Send a bird to the right" }), left = page.getByRole("button", { name: "Send a bird to the left" });
    await right.press("Enter");
    await expect(part(page, "status")).toHaveText("Now there are two on one side and four on the other.");
    await expect(right).toBeFocused();
    await right.press("Enter");
    await right.press("Enter");
    await expect(part(page, "status")).toHaveText("Now they are all on one side.");
    await expect(right).toBeHidden();
    await expect(left).toBeFocused();
    // By hand, the bird that is pressed is the one that goes.
    const box = await left.boundingBox();
    await left.click({ position: { x: box.width - 6, y: box.height / 2 } });
    await expect(part(page, "status")).toHaveText("Now there is one on one side and five on the other.");
  });

  test("whoever arrives finds a place", async ({ page }) => {
    await question(page, "made room for whoever arrives?").click();
    await expect(written(page)).toHaveText(["guarda", "chuva", "caracol"]);
    const snail = page.getByRole("button", { name: "Touch the snail" });
    await snail.press("Space");
    await expect(snail).toHaveAttribute("aria-pressed", "true");
    await expect(part(page, "status")).toHaveText("The snail went into its shell.");
    await part(page, "main").click();
    await expect(part(page, "status")).toHaveText(`${umbrella} The snail stayed beside them.`);
  });

  test("a question grows a version, and any version can be the next start", async ({ page }) => {
    const versions = part(page, "tree").getByRole("button");
    await expect(versions).toHaveCount(4);
    await question(page, "made two pictures one?").click();
    await expect(versions).toHaveCount(5);
    const first = part(page, "tree").getByRole("button", { name: "The root", exact: true });
    await first.click();
    await expect(first).toBeFocused();
    await expect(question(page, "changed what things are?")).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Open one I didn’t expect" }).click();
    await expect(part(page, "count")).toContainText("6 have grown here.");
  });

  test("everything that can be pressed keeps its target at 200% text", async ({ page }) => {
    await question(page, "made room for whoever arrives?").click();
    await question(page, "said who is with whom?").click();
    await expect(part(page, "touch").getByRole("button")).toHaveCount(3);
    const controls = page.locator("#gather button:visible");
    const small = await controls.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()).filter(box => box.width < 44 || box.height < 44).length);
    expect(small).toBe(0);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const cut = await controls.evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent.trim()));
    expect(cut).toEqual([]);
  });
});

test("either one can be pulled by hand, and then everything rests", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  const scene = part(page, "scene");
  await scene.scrollIntoViewIfNeeded();
  const box = await scene.boundingBox(), at = x => box.x + box.width * x / 360, y = box.y + box.height * 0.6;
  const pull = async (from, to) => {
    await page.mouse.move(at(from), y);
    await page.mouse.down();
    await page.mouse.move(at(to), y, { steps: 8 });
    await page.mouse.up();
  };
  await pull(272, 180);
  await expect(part(page, "status")).toHaveText(umbrella, { timeout: 15000 });
  await pull(150, 60);
  await expect(part(page, "status")).toHaveText(apart, { timeout: 15000 });
  await expect.poll(async () => {
    const before = await scene.innerHTML();
    await page.waitForTimeout(400);
    return before === await scene.innerHTML();
  }, { timeout: 15000 }).toBe(true);
});
