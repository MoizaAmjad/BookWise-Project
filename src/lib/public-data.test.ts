import { describe, expect, it } from "vitest";
import { categoryLabel, formatPrice } from "@/lib/public-data";

describe("public catalogue formatting", () => {
  it("formats fixed decimal prices without converting the amount to floating point", () => {
    expect(formatPrice({ toString: () => "1500.50" }, "PKR")).toBe("PKR 1,500.50");
  });

  it("uses readable category labels for seeded enum values", () => {
    expect(categoryLabel("HAIR")).toBe("Hair");
    expect(categoryLabel("MAKEUP")).toBe("Makeup");
  });
});
