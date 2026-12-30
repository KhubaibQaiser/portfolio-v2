import { expect, test } from "vitest";
import { launchSource } from "./launch-source";

test.each(["linkedin", "instagram", "x", "youtube"])(
  "recognizes %s launch links",
  (utm_source) => {
    expect(
      launchSource(new URLSearchParams({ utm_source, utm_campaign: "studio_launch" })),
    ).toBe(utm_source);
  },
);

test("recognizes the legacy link and ignores unrelated or arbitrary source values", () => {
  expect(launchSource(new URLSearchParams("ref=linkedin-studio"))).toBe("linkedin");
  for (const search of [
    "",
    "utm_source=linkedin",
    "utm_campaign=other&utm_source=x",
    "utm_campaign=studio_launch&utm_source=visitor@example.org",
    "ref=linkedin-studio&utm_source=x",
  ]) {
    expect(launchSource(new URLSearchParams(search))).toBeUndefined();
  }
});
