import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { wwwRedirectFunctionCode } from "./www-redirect";

describe("wwwRedirectFunctionCode", () => {
  it("blocks only the held game's media before the CDN cache", () => {
    const handler = runInNewContext(wwwRedirectFunctionCode("example.com") + "\nhandler");
    const request = (uri: string, url = "") =>
      handler({ request: { uri, headers: {}, querystring: { url: { value: url } } } });
    expect(request("/arcade/gulli-danda/gameplay.mp4").statusCode).toBe(404);
    expect(
      request("/_next/image", "%2Farcade%2Fgulli-danda%2Fswing.jpg").statusCode,
    ).toBe(404);
    expect(
      request(
        "/_next/image",
        "https%3A%2F%2Fcdn.example.com%2Fmedia%2F123-gulli-danda-lahore.jpg",
      ).statusCode,
    ).toBe(404);
    expect(request("/arcade/other/cover.jpg").uri).toBe("/arcade/other/cover.jpg");
    expect(request("/_next/image", "%2Flogo.jpg").uri).toBe("/_next/image");
  });

  it("bakes the apex host into a CloudFront Function handler", () => {
    const code = wwwRedirectFunctionCode("example.com");
    expect(code).toContain("function handler(event)");
    expect(code).toContain('var needle = "www.example.com"');
    expect(code).toContain('var location = "https://example.com" + request.uri');
    expect(code).toContain("statusCode: 301");
  });

  it("rejects hosts that are not a safe DNS name", () => {
    expect(() => wwwRedirectFunctionCode("www.example.com")).toThrow(/Invalid apex host/);
    expect(() => wwwRedirectFunctionCode('evil.com"; alert(1)')).toThrow(
      /Invalid apex host/,
    );
  });
});
