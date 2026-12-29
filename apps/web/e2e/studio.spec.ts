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
  await expect(page.locator("#places button")).toHaveText([
    "Wave",
    "Coffee",
    "Work",
    "Run",
    "Play",
    "Sleep",
    "Freshen up",
  ]);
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

test("capable phones start at full detail and can release WebGL", async ({ page }) => {
  // Headless Chromium may only expose software WebGL. Simulate a successful
  // capability check, keeping the real renderer, user controls and disposal.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 4 });
    Object.defineProperty(navigator, "deviceMemory", { value: undefined });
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
    "false",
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
  await page.getByRole("link", { name: "Resume" }).click();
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
    await expect(items).toHaveText(["Projects", "Experience", "Resume", "Contact"]);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const positions = () =>
      items.evaluateAll((nodes) =>
        nodes.map((el) => {
          const { x, y } = el.getBoundingClientRect();
          return [x, y];
        }),
      );
    const start = await positions();
    for (const label of ["Resume", "Projects", "Contact"]) {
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
    const playBuffer = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      record("tones");
      if (this.buffer && this.buffer.duration > 9) record("samples");
      playBuffer.call(this, when, offset, duration);
    };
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
  const loaded = page.waitForResponse(
    (response) =>
      response.url().includes("studio-foley") && response.url().includes(".mp3"),
    { timeout: 10000 },
  );
  await sound.click();
  expect((await loaded).ok()).toBe(true);
  await haptics.click();
  await page.reload();
  await play.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await expect(haptics).toHaveAttribute("aria-pressed", "true");
  await game.getByText("Serve", { exact: true }).click();
  const served = await counts();
  await expect(page.locator("#score")).toContainText("1/15");
  await expect(page.locator("html")).toHaveAttribute("data-samples", /^[1-9]/);
  const impact = await counts();
  expect(impact[0]).toBeGreaterThan(served[0]!);
  expect(impact[1]).toBeGreaterThan(served[1]!);
  await sound.click();
  await haptics.click();
  const muted = await counts();
  await expect(page.locator("#score")).toContainText("2 lives");
  expect(await counts()).toEqual(muted);
});

test("full-screen chat keeps the thread and draft with a reachable composer", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Open AI chat" }).click();
  const chat = page.getByRole("dialog");
  const question = chat.getByRole("textbox", { name: "Question" });
  await page.route("**/api/chat", (route) =>
    route.fulfill({ status: 429, json: { retryAfterSeconds: 60 } }),
  );
  await question.fill("What do you build?");
  await question.press("Enter");
  await expect(chat.getByRole("alert")).toBeVisible();
  await question.fill("Tell me about remote work");
  await chat.getByRole("button", { name: "Expand chat to full screen" }).click();
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [320, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => chat.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await expect(question).toBeInViewport({ ratio: 1 });
    await expect(chat.getByRole("log")).toContainText("What do you build?");
  }
  await chat.getByRole("button", { name: "Restore chat window" }).click();
  await expect(question).toHaveValue("Tell me about remote work");
  await expect(chat.getByRole("log")).toContainText("What do you build?");
  await page.keyboard.press("Escape");
  await expect(chat).not.toBeVisible();
});

test("room speed, desk decisions and basketball work with the routine paused", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  const motion = page.getByRole("button", { name: "Resume room" });
  await expect(motion).toBeVisible({ timeout: 20000 });
  await motion.click({ delay: 620 });
  await page.getByRole("button", { name: "1.5×", exact: true }).click();
  await expect(page.locator(".rate-label")).toHaveText("1.5×");
  await expect(motion).toBeVisible();
  const tools = page.getByRole("button", { name: "Room controls" });
  await tools.click();
  await page.locator("#actions").click();
  await page.locator("#places").getByText("Coffee", { exact: true }).click();
  await page.locator("#context").getByText("Coffee break", { exact: true }).click();
  await expect(page.locator("#activity")).toHaveText("Sipping coffee");
  await page.locator("#context").getByText("Work", { exact: true }).click();
  const session = page.locator("#desk-session");
  await expect(session).toContainText("How can we make search");
  const step = page.getByRole("button", { name: "Next line" });
  await step.click();
  await expect(session).toContainText("Claude");
  await step.click();
  await expect(session).toContainText("Cancel stale requests");
  await page.locator("#context").getByText("Room view").click();
  await expect(page.locator('#pins [aria-label="Sleep"]')).toBeVisible();
  const desk = page.locator('#pins [aria-label="Workspace"]');
  await expect
    .poll(async () => {
      const pin = await desk.boundingBox();
      const bubble = await session.boundingBox();
      if (!pin || !bubble) return false;
      const gap = pin.y + pin.height / 2 - bubble.y - bubble.height;
      return (
        gap > 10 &&
        gap < 32 &&
        Math.abs(pin.x + pin.width / 2 - bubble.x - bubble.width / 2) < 25
      );
    })
    .toBe(true);
  await tools.click();
  await page.locator("#map").click();
  await page.locator("#places").getByText("Play area", { exact: true }).click();
  const tray = page.locator("#context");
  await expect(tray.getByText("Start game")).toHaveCount(0);
  await tray.getByText("Turn TV on").click();
  await expect(tray.getByText("Start game")).toBeVisible();
  await tray.getByText("Light off").click();
  await tray.getByText("Turn TV off").click();
  await expect(tray.getByText("Light on")).toBeVisible();
  await tray.getByText("Play", { exact: true }).click();
  await expect(tray.getByText("Turn TV off")).toBeVisible();
  await tray.getByText("End action").click();
  await expect(page.locator("#activity")).toHaveText("Building an AI product");
  await tools.click();
  await page.locator("#map").click();
  await page.locator("#places").getByText("Play area", { exact: true }).click();
  await expect(tray.getByText("Turn TV on")).toBeVisible();
  await tools.click();
  await page.locator("#map").click();
  await page.locator("#places").getByText("Basketball", { exact: true }).click();
  await expect(session).toBeHidden();
  const score = page.locator("#context output");
  await expect(score).toHaveText("Baskets · 0");
  const shoot = page.getByRole("button", { name: "Shoot", exact: true });
  await shoot.press("Enter");
  await expect(score).toHaveText("Baskets · 1", { timeout: 12000 });
  await page.getByRole("button", { name: "Return ball" }).click();
  await expect(score).toHaveText("Baskets · 1");
  await expect(motion).toBeVisible();
});

test("studio navigation keeps a single scene and timed actions return to the routine", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 428, height: 926 });
  await page.goto("/studio/resume");
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  await expect(page.locator("#gl")).toHaveCount(0);
  await page.getByText("Back to studio").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await page.getByText("Explore in 3D").click();
  const rate = page.locator(".rate-label");
  await rate.click({ timeout: 20000 });
  await page.locator(".speed-pop").getByText("1.5×").click();
  const tools = page.getByRole("button", { name: "Room controls" });
  await tools.click();
  await expect(page.getByText("Join in")).toHaveCount(0);
  await page.locator("#actions").click();
  await page.locator("#places").getByText("Run", { exact: true }).click();
  const activity = page.locator("#activity");
  await expect(activity).toHaveText("Running");
  await page.locator("#gl").evaluate((el) => (el.dataset.instance = "original"));
  await page.locator("header nav").getByText("Projects").click();
  await expect(page.locator(".room")).toBeHidden();
  await page.getByText("Back to studio").click();
  await expect(page.locator("#gl")).toBeVisible();
  await expect(page.locator("#gl")).toHaveAttribute("data-instance", "original");
  await expect(rate).toHaveText("1.5×");
  await expect(page.getByRole("button", { name: "Resume room" })).toBeVisible();
  await expect(activity).toHaveText("Running");
  await page.locator("#motion").click();
  await page.locator("header nav").getByText("Resume").click();
  await expect(page.locator(".room")).toBeHidden();
  await expect(activity).toHaveText("Taking a game break", { timeout: 22000 });
  await page.getByText("Back to studio").click();
  await expect(page.locator("#gl")).toBeVisible();
  await expect(page.locator("#gl")).toHaveAttribute("data-instance", "original");
  await expect(page.locator("#end-action")).toBeHidden();
  await page.reload();
  await expect(page.getByText("Explore in 3D")).toBeVisible();
  await expect(rate).toHaveText("1×");
});

test("studio uses its own tab, home-screen and install icons", async ({
  page,
  request,
}) => {
  await page.goto("/studio/resume");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    /^\/studio\/icon\.svg/,
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    /^\/studio\/apple-icon\.png/,
  );
  const manifest = page.locator('link[rel="manifest"]');
  await expect(manifest).toHaveAttribute("href", "/studio/manifest.webmanifest");
  const data = await (await request.get("/studio/manifest.webmanifest")).json();
  expect(data.start_url).toBe("/studio");
  expect(data.icons.map((i: { sizes: string }) => i.sizes)).toEqual([
    "192x192",
    "512x512",
  ]);
  for (const icon of data.icons) {
    const response = await request.get(icon.src);
    expect(response.headers()["content-type"]).toContain("image/png");
  }
  await page.goto("/");
  await expect(manifest).toHaveAttribute("href", "/manifest.webmanifest");
});

test("assistant tables keep readable labels and stack on phones", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  const delta = [
    "| What | Details |",
    "| --- | --- |",
    "| **Core expertise** | Frontend engineering with React, TypeScript and Next.js. Focus on accessibility, performance and usable product interfaces. |",
    "| **Key achievements** | • Built a design system.<br>• Improved the experience.<br />• Added tests. |",
    "| **Location & availability** | Flexible overlap with distributed teams. |",
  ].join("\n");
  const stream =
    [
      { type: "start", messageId: "answer" },
      { type: "text-start", id: "0" },
      { type: "text-delta", id: "0", delta },
      { type: "text-end", id: "0" },
      { type: "finish" },
    ]
      .map((event) => "data: " + JSON.stringify(event) + "\n\n")
      .join("") + "data: [DONE]\n\n";
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      contentType: "text/event-stream",
      headers: { "x-vercel-ai-ui-message-stream": "v1" },
      body: stream,
    }),
  );
  await page.goto("/studio");
  await page.getByRole("button", { name: "Open AI chat" }).click();
  const question = page.getByRole("textbox", { name: "Question" });
  await question.fill("What's your background?");
  await question.press("Enter");
  const table = page.locator(".chatlog table");
  await expect(table.locator("br")).toHaveCount(2);
  await expect(table).not.toContainText("<br");
  for (const expanded of [false, true]) {
    if (expanded)
      await page.getByRole("button", { name: "Expand chat to full screen" }).click();
    const cells = table.locator("tbody tr").first().locator("td");
    await expect
      .poll(() =>
        cells.evaluateAll(([label, details]) => {
          const a = label!.getBoundingClientRect(),
            b = details!.getBoundingClientRect();
          return a.width >= 130 && b.width > 2 * a.width;
        }),
      )
      .toBe(true);
  }
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await expect
      .poll(() =>
        table
          .locator("tbody tr")
          .first()
          .evaluate((row) => {
            const [label, details] = Array.from(row.querySelectorAll("td"), (cell) =>
              cell.getBoundingClientRect(),
            );
            return label!.bottom <= details!.top && row.scrollWidth <= row.clientWidth;
          }),
      )
      .toBe(true);
    await expect(page.getByRole("textbox", { name: "Question" })).toBeInViewport();
  }
});
