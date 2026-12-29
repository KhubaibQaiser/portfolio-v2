import { expect, test } from "vitest";
import { experienceFixtures } from "@portfolio/data/fixtures";
import { filterExperienceForSite } from "@portfolio/shared/schemas";
import { locationsFor, cityFor } from "@/features/studio/data";

test("the globe keeps a home marker, deduplicates co-located roles and respects public visibility", () => {
  const roles = [
    "Jakarta, Indonesia",
    "Jakarta",
    "Jersey City, NJ",
    "Austin, TX",
    "Remote",
  ].map((location, i) => ({
    ...experienceFixtures[0]!,
    location,
    show_on_site: i !== 3,
  }));
  const places = locationsFor(filterExperienceForSite(roles));
  expect(places.map((c) => c.label)).toEqual(["Islamabad", "Jersey City", "Jakarta"]);
  expect(cityFor("Remote")).toBeUndefined();
  expect(cityFor(" San Francisco, CA ")?.zone).toBe("America/Los_Angeles");
  expect(locationsFor([])[0]?.zone).toBe("Asia/Karachi");
});
