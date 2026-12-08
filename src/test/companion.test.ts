import { describe, expect, it } from "vitest";
import { coinSide } from "@/lib/companion";

describe("coin toss", () => {
  it("lands on each side for half of all possible values", () => {
    const sides = Array.from({ length: 256 }, (_, n) => coinSide(n));
    expect(sides.filter((s) => s === "Heads")).toHaveLength(128);
    expect(sides.filter((s) => s === "Tails")).toHaveLength(128);
  });
});
