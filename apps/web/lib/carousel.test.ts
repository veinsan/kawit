import { describe, expect, it } from "vitest";
import { rubberBand, swipeTarget } from "./carousel";

describe("rubberBand", () => {
  it("follows less than the finger and never reaches the full width", () => {
    expect(Math.abs(rubberBand(100, 800))).toBeLessThan(100);
    expect(rubberBand(10_000, 800)).toBeLessThan(800);
    expect(rubberBand(-100, 800)).toBeCloseTo(-rubberBand(100, 800));
  });
});

describe("swipeTarget", () => {
  it("moves one slide on a long drag or a fast flick", () => {
    expect(swipeTarget(1, -300, 0, 800, 4)).toBe(2);
    expect(swipeTarget(1, -40, -0.9, 800, 4)).toBe(2);
    expect(swipeTarget(1, 40, 0.9, 800, 4)).toBe(0);
  });
  it("snaps back on a short slow drag and stays inside the ends", () => {
    expect(swipeTarget(1, -40, -0.1, 800, 4)).toBe(1);
    expect(swipeTarget(4, -400, -1, 800, 4)).toBe(4);
    expect(swipeTarget(0, 400, 1, 800, 4)).toBe(0);
  });
});
