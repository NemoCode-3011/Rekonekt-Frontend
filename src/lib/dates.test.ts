import { describe, expect, it } from "vitest";
import { lifeSpan } from "./dates";
import { imageCredit } from "./text";

const noDates = { birth_date: null, death_date: null };

describe("lifeSpan", () => {
  it("uses the years from exact dates", () => {
    expect(lifeSpan({ birth_date: "1904-11-16", death_date: "1996-05-11" })).toBe("1904–1996");
  });

  it("prefers the written text when there's no exact record", () => {
    expect(lifeSpan({ ...noDates, birth_display: "c. 1933", death_display: "2001" })).toBe(
      "c. 1933–2001",
    );
  });

  it("mixes written text with an exact date", () => {
    expect(lifeSpan({ birth_date: null, death_date: "1978-04-13", birth_display: "1900s" })).toBe(
      "1900s–1978",
    );
  });

  it("handles one side only, or nothing", () => {
    expect(lifeSpan({ ...noDates, birth_display: "1920s" })).toBe("Born 1920s");
    expect(lifeSpan({ ...noDates, death_display: "unknown" })).toBe("Died unknown");
    expect(lifeSpan({ ...noDates, birth_display: "  " })).toBeNull();
    expect(lifeSpan(noDates)).toBeNull();
  });
});

describe("imageCredit", () => {
  it("joins the credit and license", () => {
    expect(imageCredit("National Archives", "CC BY 4.0")).toBe("National Archives · CC BY 4.0");
    expect(imageCredit(null, "Public domain")).toBe("Public domain");
    expect(imageCredit(" ", undefined)).toBeNull();
  });
});
