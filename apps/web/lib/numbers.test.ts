import { describe, expect, it } from "vitest";
import { splitNumbers } from "./numbers";

describe("splitNumbers", () => {
  it("marks Indonesian decimals, percentages, and years", () => {
    expect(splitNumbers("Kebun 0,4993 ha (100,0%) sejak 2020.")).toEqual([
      { text: "Kebun ", number: false },
      { text: "0,4993", number: true },
      { text: " ha (", number: false },
      { text: "100,0", number: true },
      { text: "%) sejak ", number: false },
      { text: "2020", number: true },
      { text: ".", number: false },
    ]);
  });

  it("keeps text without numbers whole", () => {
    expect(splitNumbers("Status BIRU.")).toEqual([{ text: "Status BIRU.", number: false }]);
  });
});
