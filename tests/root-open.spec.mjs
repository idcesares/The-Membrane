import { expect, test } from "@playwright/test";

const url = "/examples/root-open.html";
const part = (page, name) => page.locator(`#open [data-mp-part="${name}"]`);
const question = (page, name) => part(page, "questions").getByRole("button", { name });
const outside = page => part(page, "touch").getByRole("button");
const caption = page => part(page, "scene").locator(".open-caption");
const everyone = "The cat, the umbrella and the ball went out to the pavement.";

test("without JavaScript the door stays ajar and nothing pretends to work", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(url);
  await expect(caption(page)).toHaveText("An eye in the dark.");
  await expect(page.locator("#open button:visible, #open input:visible")).toHaveCount(0);
  await page.close();
});

test.describe("with reduced motion the door arrives at once", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.setViewportSize({ width: 360, height: 900 });
    await page.goto(url);
  });

  test("one button peeks, opens and closes", async ({ page }) => {
    const main = part(page, "main");
    await main.focus();
    for (const [text, next] of [
      ["Open. The light came on, and it was the cat.", "Close"],
      ["It closed, and what was inside is still there.", "Peek"],
      ["Ajar. There’s an eye in the dark.", "Open"],
    ]) {
      await page.keyboard.press("Enter");
      await expect(part(page, "status")).toHaveText(text);
      await expect(main).toHaveText(next);
      await expect(main).toBeFocused();
    }
  });

  test("the slider moves the same door", async ({ page }) => {
    const door = page.getByRole("slider", { name: "How far the door is open" });
    await expect(door).toHaveAttribute("aria-valuetext", "ajar");
    await door.focus();
    await page.keyboard.press("End");
    await expect(door).toHaveAttribute("aria-valuetext", "open");
    await expect(caption(page)).toHaveText("It was the cat.");
    await page.keyboard.press("Home");
    await expect(door).toHaveAttribute("aria-valuetext", "closed");
    await expect(part(page, "status")).toHaveText("It closed, and what was inside is still there.");
    // Browsers disagree on what the left and right arrows do in a right-to-left slider. Up opens in all of them.
    await page.keyboard.press("ArrowUp");
    await expect(door).toHaveValue("1");
  });

  test("a door that can’t stop halfway goes all the way", async ({ page }) => {
    await question(page, "let you peek?").click();
    const main = part(page, "main");
    await expect(main).toHaveText("Close");
    await main.click();
    await expect(main).toHaveText("Open");
    await part(page, "range").focus();
    await page.keyboard.press("ArrowUp");
    await expect(part(page, "status")).toHaveText("Open. The light came on, and it was the cat.");
  });

  test("whoever comes out can be pressed, and goes back in before the door closes", async ({ page }) => {
    await question(page, "let out whoever is inside?").click();
    await expect(outside(page)).toHaveCount(0);
    await part(page, "main").click();
    await expect(part(page, "status")).toContainText(everyone);
    await expect(outside(page)).toHaveText(["Call the cat", "Open the umbrella", "Kick the ball"]);
    const umbrella = page.getByRole("button", { name: "Open the umbrella" });
    await umbrella.press("Space");
    await expect(umbrella).toHaveAttribute("aria-pressed", "true");
    await expect(part(page, "status")).toHaveText("The umbrella opened.");
    await part(page, "main").click();
    await expect(part(page, "status")).toHaveText("It closed, and what was inside is still there. Everyone went in before the door closed.");
    await expect(outside(page)).toHaveCount(0);
  });

  test("each visit can bring another hour and another welcome", async ({ page }) => {
    await question(page, "changed with the hour?").click();
    await question(page, "knew you?").click();
    const main = part(page, "main");
    for (let press = 0; press < 3; press++) await main.click();
    await expect(part(page, "status")).toHaveText("Ajar. Someone is asleep in there. It’s afternoon. The doormat asked: again?");
    for (let press = 0; press < 3; press++) await main.click();
    await expect(part(page, "status")).toHaveText("Ajar. The light is on in the room. It’s night. The doormat now says: come in.");
  });

  test("a question grows a version, and any version can be the next start", async ({ page }) => {
    const versions = part(page, "tree").getByRole("button");
    await expect(versions).toHaveCount(4);
    await question(page, "kept another door?").click();
    await expect(versions).toHaveCount(5);
    const first = part(page, "tree").getByRole("button", { name: "The root", exact: true });
    await first.click();
    await expect(first).toBeFocused();
    await expect(question(page, "let you peek?")).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Open one I didn’t expect" }).click();
    await expect(part(page, "count")).toContainText("6 have grown here.");
  });

  test("everything that can be pressed keeps its target at 200% text", async ({ page }) => {
    await question(page, "let out whoever is inside?").click();
    await part(page, "main").click();
    await expect(outside(page)).toHaveCount(3);
    const controls = page.locator("#open button:visible");
    const small = await controls.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()).filter(box => box.width < 44 || box.height < 44).length);
    expect(small).toBe(0);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const cut = await controls.evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent.trim()));
    expect(cut).toEqual([]);
  });
});

test("the door follows the hand, waits for whoever is outside, and then rests", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  const scene = part(page, "scene");
  await question(page, "let out whoever is inside?").click();
  await scene.scrollIntoViewIfNeeded();
  const box = await part(page, "range").boundingBox();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 2, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(part(page, "status")).toHaveText(everyone, { timeout: 15000 });
  await part(page, "main").click();
  await expect(caption(page)).toHaveText("Closed, and it’s all in there.", { timeout: 15000 });
  await expect(part(page, "status")).toContainText("Everyone went in before the door closed.");
  await expect.poll(async () => {
    const before = await scene.innerHTML();
    await page.waitForTimeout(400);
    return before === await scene.innerHTML();
  }, { timeout: 15000 }).toBe(true);
});
