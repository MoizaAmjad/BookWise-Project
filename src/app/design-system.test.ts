import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const cssPath = fileURLToPath(new URL("./globals.css", import.meta.url));
const css = readFileSync(cssPath, "utf8");

describe("BookWise design tokens", () => {
  it("uses the SRS brand colors", () => {
    expect(css).toContain("--lime: #A3E635");
    expect(css).toContain("--dolphin: #0EA5E9");
    expect(css).toContain("--amethyst: #A855F7");
    expect(css).toContain("--ink: #181326");
    expect(css).toContain("--off-white: #FBFAFE");
  });
});
