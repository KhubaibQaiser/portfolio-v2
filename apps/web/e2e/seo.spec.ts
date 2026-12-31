import { expect, test } from "@playwright/test";

test("social crawlers see the studio card without running JavaScript", async ({
  request,
}) => {
  const response = await request.get("/", {
    headers: { "User-Agent": "LinkedInBot/1.0 (+http://www.linkedin.com)" },
  });
  const head = (await response.text()).split("</head>")[0]!;
  const image = head.match(/property="og:image" content="([^"]+)"/)?.[1];
  expect(image).toMatch(
    /^https?:\/\/.+\/_next\/static\/media\/studio-preview\.[\w-]+\.jpg$/,
  );
  expect(head).toContain(`name="twitter:image" content="${image}"`);
  expect(head).toContain('property="og:image:width" content="1200"');
  expect(head).toContain('property="og:image:height" content="630"');
  expect(head).toContain('property="og:image:alt" content="Meet Mini Me.');
  expect(head).toMatch(/property="og:description" content="[^"]*interactive 3D studio/);

  const path = new URL(image!).pathname;
  const asset = await request.get(path);
  expect(asset.status()).toBe(200);
  expect(asset.headers()["content-type"]).toContain("image/jpeg");
  for (const legacy of ["opengraph-image", "twitter-image"]) {
    const res = await request.get(`/${legacy}?old`, { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(new URL(res.headers().location!, res.url()).pathname).toBe(path);
  }
});

test("robots.txt disallows analytics and api", async ({ request }) => {
  const res = await request.get("/robots.txt");
  expect(res.ok()).toBeTruthy();
  const body = await res.text();
  expect(body).toContain("Disallow: /api/");
  expect(body).toContain("Disallow: /analytics");
  expect(body).toContain("Sitemap:");
});

test("sitemap lists core urls with CMS lastModified and omits analytics", async ({
  request,
}) => {
  const res = await request.get("/sitemap.xml");
  expect(res.ok()).toBeTruthy();
  const xml = await res.text();
  expect(xml).toContain("/projects/contoso-analytics");
  expect(xml).toContain("/resume");
  expect(xml).toContain("/contact");
  expect(xml).not.toContain("/studio");
  expect(xml).not.toContain("/analytics");
  expect(xml).toContain("2024-01-01");
  const today = new Date().toISOString().slice(0, 10);
  expect(xml).not.toContain(`<lastmod>${today}`);
});

test("home has a single h1 and valid person json-ld", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  const jsonLd = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  const parsed = jsonLd.map((text) => JSON.parse(text) as { "@type": unknown });
  expect(parsed.some((node) => node["@type"] === "Person")).toBe(true);
  expect(parsed.some((node) => node["@type"] === "ProfilePage")).toBe(true);
  expect(parsed.some((node) => node["@type"] === "FAQPage")).toBe(false);
  expect(
    parsed.some(
      (node) => Array.isArray(node["@type"]) && node["@type"].includes("Person"),
    ),
  ).toBe(false);
  await expect(page.locator('header a[href="/projects"]')).toBeVisible();
});

test("analytics is noindex", async ({ page }) => {
  await page.goto("/analytics");
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  expect(robots).toMatch(/noindex/i);
});

test("project slug has breadcrumbs, related links, and og type website", async ({
  page,
}) => {
  await page.goto("/projects/contoso-analytics");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  const ogType = await page.locator('meta[property="og:type"]').getAttribute("content");
  expect(ogType).toBe("website");
});

test("preview URLs redirect once to their public equivalents with query strings", async ({
  request,
}) => {
  for (const suffix of [
    "",
    "/projects",
    "/projects/contoso-analytics",
    "/contact",
    "/resume",
    "/manifest.webmanifest",
    "/icon.svg",
    "/apple-icon.png",
  ]) {
    const res = await request.get("/studio" + suffix + "?ref=shared", {
      maxRedirects: 0,
    });
    expect(res.status()).toBe(308);
    const url = new URL(res.headers().location!, res.url());
    expect(url.pathname).toBe(suffix || "/");
    expect(url.search).toBe("?ref=shared");
  }
});

test("public pages have their own canonical URL and allow indexing", async ({
  request,
}) => {
  for (const path of [
    "/",
    "/projects",
    "/projects/contoso-analytics",
    "/contact",
    "/resume",
  ]) {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    const html = await res.text();
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(new URL(canonical!).pathname).toBe(path);
    expect(html).toContain('name="robots" content="index, follow');
    expect(html).not.toContain('href="/studio');
  }
});

test("old Gulli Danda links temporarily point to the teaser", async ({ request }) => {
  for (const prefix of ["/projects", "/games", "/studio/projects", "/studio/games"]) {
    const res = await request.get(prefix + "/gulli-danda", { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(new URL(res.headers().location!).href).toBe(
      "https://gulli-danda.khubaibqaiser.com/",
    );
  }
});

test("games has its own canonical URL and rejects non-game aliases", async ({
  page,
  request,
}) => {
  await page.goto("/games");
  await expect(page.locator("h1")).toHaveText("Games");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/games$/);
  await expect(page.locator("canvas#gl")).toHaveCount(0);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/games</loc>");
  expect(sitemap).not.toContain("/games/");
  for (const slug of ["contoso-analytics", "missing-game"]) {
    const res = await request.get("/games/" + slug, { maxRedirects: 0 });
    expect(res.status()).toBe(404);
  }
});
