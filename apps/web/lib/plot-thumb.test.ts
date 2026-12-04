import { describe, expect, it } from "vitest";
import { IMAGERY_PX, thumbStyle, type Bounds } from "./plot-thumb";

// The demo area: lon 107.47 to 107.84, lat -7.33 to -7.02.
const BOUNDS: Bounds = [107.47, -7.33, 107.84, -7.02];
const px = (value: string) => value.split(" ").map((v) => Number.parseFloat(v));

describe("thumbStyle", () => {
  it("scales the image so the window of ground fills the square", () => {
    const style = thumbStyle(107.655, -7.175, BOUNDS, 48, 400)!;
    const [w, h] = px(style.backgroundSize);
    // About 10 m per image pixel, so 400 m is about 40 pixels shown in 48: a little over 1.2 times.
    expect(w / IMAGERY_PX.width).toBeGreaterThan(1.1);
    expect(w / IMAGERY_PX.width).toBeLessThan(1.3);
    expect(h).toBeGreaterThan(0);
  });

  it("centres the plot: the image centre sits at the middle of the square", () => {
    const style = thumbStyle(107.655, -7.175, BOUNDS, 48, 400)!;
    const [w, h] = px(style.backgroundSize);
    const [x, y] = px(style.backgroundPosition);
    expect(-x + 24).toBeCloseTo(w / 2, 0);
    expect(-y + 24).toBeCloseTo(h / 2, 0);
  });

  it("puts the north-west corner at the top left and refuses plots outside the imagery", () => {
    const [x, y] = px(thumbStyle(107.47, -7.02, BOUNDS, 48, 400)!.backgroundPosition);
    expect(x).toBeCloseTo(24, 0);
    expect(y).toBeCloseTo(24, 0);
    expect(thumbStyle(106.9, -6.9, BOUNDS, 48, 400)).toBeNull();
  });
});
