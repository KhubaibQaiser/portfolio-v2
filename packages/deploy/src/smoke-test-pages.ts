import { getStackOutput } from "./aws-cli.js";
import { DEFAULT_APP_NAME } from "./ssm-paths.js";

const domain = process.env.DOMAIN_NAME;
const site = domain
  ? `https://${domain}`
  : getStackOutput(
      `${process.env.PORTFOLIO_APP_NAME ?? DEFAULT_APP_NAME}-Web`,
      "SiteUrl",
      process.env.AWS_REGION ?? process.env.AWS_DEFAULT_REGION,
    );
const urls = ["/", "/projects", "/games", "/resume", "/contact"].map(
  (path) => new URL(path, site),
);
if (domain) urls.push(new URL(`https://admin.${domain}/`));

// A Lambda import failure behind CloudFront can return HTTP 200 with a JSON body.
for (const url of urls) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  const type = response.headers.get("content-type") ?? "";
  const html = await response.text();
  if (
    response.status !== 200 ||
    !type.startsWith("text/html") ||
    !/<html[\s>]/i.test(html)
  ) {
    throw new Error(
      `Expected an HTML page at ${url}, received HTTP ${response.status} (${type})`,
    );
  }
  if (url.origin === new URL(site).origin) {
    if (
      !html.includes('aria-label="Portfolio"') ||
      /<meta name="robots" content="[^"]*noindex/i.test(html)
    ) {
      throw new Error("Expected the indexable studio layout at " + url);
    }
    if (/gulli[- ]danda/i.test(html)) {
      throw new Error("Unreleased game visible at " + url);
    }
    if (url.pathname === "/" && !html.includes('aria-label="Interactive home studio"')) {
      throw new Error("Studio room missing from the homepage");
    }
  }
  console.log(`Verified HTML at ${url}`);
}

// During the teaser period even previously shared links should leave the portfolio.
for (const path of ["/projects/gulli-danda", "/games/gulli-danda"]) {
  const response = await fetch(new URL(path, site), {
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
  const location = response.headers.get("location");
  if (
    response.status !== 307 ||
    !location ||
    new URL(location).href !== "https://gulli-danda.khubaibqaiser.com/"
  ) {
    throw new Error(
      `Expected a temporary teaser redirect at ${path}, got ${response.status}`,
    );
  }
}
if (domain) {
  for (const file of ["cover.jpg", "swing.jpg", "hunza.jpg", "gameplay.mp4"]) {
    const url = new URL("/arcade/gulli-danda/" + file, site);
    const response = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(30000),
    });
    if (response.status !== 404)
      throw new Error("Unreleased gameplay accessible at " + url);
  }
}
