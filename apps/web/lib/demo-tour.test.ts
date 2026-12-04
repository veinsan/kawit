import { describe, expect, it } from "vitest";
import { DEMO_BIRU_PLOT, nextStepIndex, tourSteps, type TourFacts } from "./demo-tour";

const fresh: TourFacts = { requested: false, answered: false, decided: false, merahMoved: false, dossier: false, euLotId: "lot-1" };

describe("tourSteps", () => {
  it("starts at the evidence request on a fresh demo and never ticks untracked steps", () => {
    const steps = tourSteps(fresh);
    expect(nextStepIndex(steps)).toBe(1);
    expect(steps[1].href).toBe(`/eksportir/review/${DEMO_BIRU_PLOT}`);
    expect(steps.filter((s) => s.done === null).map((s) => s.href)).toEqual(["/eksportir/peta", "/l/contoh"]);
  });

  it("moves on as the data records each step, and the farmer step happens as the farmer", () => {
    const steps = tourSteps({ ...fresh, requested: true });
    expect(nextStepIndex(steps)).toBe(2);
    expect(steps[2].as).toBe("farmer");
    expect(nextStepIndex(tourSteps({ ...fresh, requested: true, answered: true, decided: true }))).toBe(4);
  });

  it("links the lot steps to the EU lot, or to the lot list when it is missing", () => {
    expect(tourSteps(fresh)[4].href).toBe("/eksportir/lot/lot-1");
    expect(tourSteps({ ...fresh, euLotId: null })[5].href).toBe("/eksportir/lot");
  });

  it("reports the end when every tracked step is done", () => {
    expect(nextStepIndex(tourSteps({ ...fresh, requested: true, answered: true, decided: true, merahMoved: true, dossier: true }))).toBe(-1);
  });
});
