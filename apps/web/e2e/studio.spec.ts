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
  await expect(page.locator(".studio")).toHaveAttribute("data-renderer", "basic");
  await expect(page.locator(".logo")).toContainText(siteConfigFixture.name);
  await page.locator(".links").getByText("Experience").click();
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
  await page.getByRole("button", { name: /Get in touch/ }).click();
  await expect(page.getByRole("region", { name: "Contact" })).toBeVisible();
});

test("studio actions and master switches work in reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio");
  const renderer = page.locator(".studio");
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  await expect(renderer).toHaveAttribute("data-renderer", "ready", {
    timeout: 20000,
  });
  await page.locator("#actions").click();
  await page.locator("#places").getByText("Work", { exact: true }).click();
  await page.getByRole("button", { name: "Raise desk" }).click();
  await expect(page.getByRole("button", { name: "Lower desk" })).toBeVisible();
  await page.locator("#lights").click();
  await page.getByRole("button", { name: "All off" }).click();
  await expect(page.locator("#places button").filter({ hasText: "Off" })).toHaveCount(6);
  await page.getByRole("button", { name: "All on" }).click();
  await expect(page.locator("#places button").filter({ hasText: /· On/ })).toHaveCount(6);
  await page.keyboard.press("Escape");
  await page.locator("#reset").click();
  await page.locator(".links").getByText("Experience").click();
  await expect(page.locator(".homeTag")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".homeTag")).toContainText("Islamabad");
  await page.getByRole("button", { name: "Recenter" }).click();
  await page.keyboard.press("Escape");
  await page.locator(".bar").getByText(/Play/).click();
  await page.getByRole("button", { name: "Serve" }).click();
  await expect(page.locator("#score")).toContainText("1/15", { timeout: 10000 });
});

test("mobile defers the 3D world until requested", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  const renderer = page.locator(".studio");
  await expect(renderer).toHaveAttribute("data-renderer", "invite");
  await expect(page.locator("#poster")).toBeVisible();
  await expect(page.getByRole("heading", { name: /AI Product Engineer/ })).toBeVisible();
  await page.locator(".overview").getByText("Products").click();
  await expect(page.getByRole("link", { name: /All projects/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  await expect(renderer).toHaveAttribute("data-renderer", "ready", { timeout: 20000 });
  await expect(page.locator("#poster")).toBeHidden();
  await page.getByRole("button", { name: "Exit 3D" }).click();
  await expect(page.locator("#poster")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
