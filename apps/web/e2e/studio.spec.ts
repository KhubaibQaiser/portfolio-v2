import { test, expect } from "@playwright/test";
import { siteConfigFixture } from "@portfolio/data/fixtures";

test("studio is unlisted, with working portfolio and chat when WebGL is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", { value: undefined }),
  );
  await page.goto("/studio");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    /noindex/,
  );
  await expect(page.locator(".room")).toHaveAttribute("data-renderer", "basic");
  await expect(page.locator(".logo")).toContainText(siteConfigFixture.name);
  await page.locator("header nav").getByText("Experience").click();
  await page.getByRole("button", { name: "Timeline" }).click();
  await expect(page.locator(".timeline button").nth(1)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open AI chat" }).click();
  await page.route("**/api/chat", (route) =>
    route.fulfill({ status: 429, json: { retryAfterSeconds: 60 } }),
  );
  await page.getByRole("textbox", { name: "Question" }).fill("What do you build?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "seconds before retrying",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Contact" }).click();
  await expect(page.getByRole("region", { name: "Contact" })).toBeVisible();
});

test("studio actions and master switches work in reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio");
  const renderer = page.locator(".room");
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  await expect(renderer).toHaveAttribute("data-renderer", "ready", {
    timeout: 20000,
  });
  await page.getByRole("button", { name: "Room controls" }).click();
  await page.locator("#actions").click();
  await page.locator("#places").getByText("Work", { exact: true }).click();
  await page.setViewportSize({ width: 320, height: 740 });
  const roomBounds = await page.locator("#gl").boundingBox();
  const controls = await page.locator("#context").boundingBox();
  expect(controls!.y).toBeGreaterThanOrEqual(roomBounds!.y + roomBounds!.height);
  await page.getByRole("button", { name: "Raise desk" }).click();
  await expect(page.getByRole("button", { name: "Lower desk" })).toBeVisible();
  await page.getByRole("button", { name: "Room controls" }).click();
  await page.locator("#lights").click();
  await page.getByRole("button", { name: "All off" }).click();
  await expect(page.locator("#places button").filter({ hasText: "Off" })).toHaveCount(6);
  await page.getByRole("button", { name: "All on" }).click();
  await expect(page.locator("#places button").filter({ hasText: /· On/ })).toHaveCount(6);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Room controls" }).click();
  await page.locator("#reset").click();
  await page.locator("header nav").getByText("Experience").click();
  await expect(page.locator(".homeTag")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".homeTag")).toContainText("Islamabad");
  const map = await page.locator("#globePane").boundingBox();
  const toolbar = page.getByRole("group", { name: "Globe controls" });
  expect((await toolbar.boundingBox())!.y).toBeGreaterThanOrEqual(map!.y + map!.height);
  expect(await toolbar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.getByRole("button", { name: "Recenter" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Room controls" }).click();
  await page.getByRole("dialog").getByText("Play", { exact: true }).click();
  await page.getByRole("button", { name: "Serve" }).click();
  await expect(page.locator("#score")).toContainText("1/15", { timeout: 10000 });
});

test("phones automatically enter lite mode and can release WebGL", async ({ page }) => {
  // Headless Chromium may only expose software WebGL. Simulate a successful
  // capability check, keeping the real renderer, user controls and disposal.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(get, {
      apply(target, canvas, args) {
        if (args[1]?.failIfMajorPerformanceCaveat)
          args[1] = { ...args[1], failIfMajorPerformanceCaveat: false };
        return Reflect.apply(target, canvas, args);
      },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  const renderer = page.locator(".room");
  await expect(renderer).toHaveAttribute("data-renderer", "ready", { timeout: 20000 });
  await expect(page.locator("#poster")).toBeHidden();
  await expect(page.getByRole("heading", { name: /AI Product Engineer/ })).toBeVisible();
  await page.getByRole("button", { name: "Room controls" }).click();
  await expect(page.getByRole("button", { name: "Lite mode" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Exit 3D" }).click();
  await expect(page.locator("#poster")).toBeVisible();
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  await expect(renderer).toHaveAttribute("data-renderer", "ready", { timeout: 20000 });
  await page
    .locator("#gl")
    .evaluate((el) => el.dispatchEvent(new Event("webglcontextlost")));
  await expect(renderer).toHaveAttribute("data-renderer", "basic");
  await expect(page.getByRole("link", { name: "View projects" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("a major WebGL performance caveat offers manual entry", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(get, {
      apply(target, canvas, args) {
        if (args[1]?.failIfMajorPerformanceCaveat) return null;
        return Reflect.apply(target, canvas, args);
      },
    });
  });
  await page.goto("/studio");
  await expect(page.locator(".room")).toHaveAttribute("data-renderer", "invite");
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  await expect(page.locator(".room")).toHaveAttribute("data-renderer", "ready", {
    timeout: 20000,
  });
  await page.getByRole("link", { name: "View projects" }).click();
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
});

test("data saver keeps the 3D bundle optional", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "connection", { value: { saveData: true } }),
  );
  await page.goto("/studio");
  await expect(page.locator(".room")).toHaveAttribute("data-renderer", "invite");
  await expect(page.locator("#poster")).toBeVisible();
});

test("studio routes stay unlisted and retain the assistant draft", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Open AI chat" }).click();
  await page.getByRole("textbox", { name: "Question" }).fill("Show me the stack");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "View projects" }).click();
  await page.getByRole("button", { name: /^web$/i }).click();
  await page.getByRole("link", { name: /Contoso Analytics/ }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    /noindex/,
  );
  await page.getByRole("button", { name: "Open AI chat" }).click();
  await expect(page.getByRole("textbox", { name: "Question" })).toHaveValue(
    "Show me the stack",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Résumé" }).click();
  await expect(page.getByRole("button", { name: /Download PDF/ })).toBeVisible();
  await page.locator("header").getByText("Contact").click();
  await page.route("**/api/contact", (route) =>
    route.fulfill({ json: { success: true } }),
  );
  const form = page.getByRole("region", { name: "Contact" });
  await form.getByLabel("Name").fill("Test Visitor");
  await form.getByLabel("Email", { exact: true }).fill("test@example.com");
  await form.getByLabel("Subject").fill("Project enquiry");
  await form.getByLabel("Message").fill("Testing the studio contact flow.");
  await form.getByRole("button", { name: "Send Message" }).click();
  await expect(form.getByRole("status")).toContainText(/Message sent/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.getByRole("link", { name: "Back to studio" }).click();
  await expect(page.locator("#poster")).toBeVisible();
});

test("studio navigation stays in place across routes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/studio");
    const nav = page.getByRole("navigation", { name: "Portfolio" });
    const items = nav.locator("a,button");
    await expect(items).toHaveText(["Projects", "Experience", "Résumé", "Contact"]);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const positions = () =>
      items.evaluateAll((nodes) =>
        nodes.map((el) => {
          const { x, y } = el.getBoundingClientRect();
          return [x, y];
        }),
      );
    const start = await positions();
    for (const label of ["Résumé", "Projects", "Contact"]) {
      const link = nav.getByText(label, { exact: true });
      await link.click();
      await expect(link).toHaveAttribute("aria-current", "page");
      expect(await positions()).toEqual(start);
    }
  }
});

test("game effects are opt-in, survive a reload and can be muted during play", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const record = (key: string) =>
      (document.documentElement.dataset[key] = String(
        Number(document.documentElement.dataset[key] ?? 0) + 1,
      ));
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      record("tones");
      start.call(this, when);
    };
    Object.defineProperty(navigator, "vibrate", {
      value: (duration: number) => {
        if (duration > 0) record("pulses");
        return true;
      },
    });
  });
  await page.goto("/studio");
  const play = page.locator("footer").getByText("Play", { exact: true });
  await play.click();
  const game = page.getByRole("dialog");
  const sound = game.getByRole("button", { name: "Sound effects" });
  const haptics = game.getByRole("button", { name: "Haptics" });
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(haptics).toHaveAttribute("aria-pressed", "false");
  const counts = () =>
    page.evaluate(() => {
      const { tones, pulses } = document.documentElement.dataset;
      return [Number(tones ?? 0), Number(pulses ?? 0)];
    });
  expect(await counts()).toEqual([0, 0]);
  await sound.click();
  await haptics.click();
  await page.reload();
  await play.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await expect(haptics).toHaveAttribute("aria-pressed", "true");
  await game.getByText("Serve", { exact: true }).click();
  const served = await counts();
  await expect(page.locator("#score")).toContainText("1/15");
  const impact = await counts();
  expect(impact[0]).toBeGreaterThan(served[0]!);
  expect(impact[1]).toBeGreaterThan(served[1]!);
  await sound.click();
  await haptics.click();
  const muted = await counts();
  await expect(page.locator("#score")).toContainText("2 lives");
  expect(await counts()).toEqual(muted);
});
