import { describe, expect, it } from "vitest";
import { lotFlow } from "./lot-flow";

const lots = [
  { id: "eu1", code: "EU-1", market: "eu" as const },
  { id: "r1", code: "REG-1", market: "reguler" as const },
];

describe("lotFlow", () => {
  const { nodes, links } = lotFlow(
    [
      { group: "B", verified: true, lotId: "eu1", grams: 60_000 },
      { group: "A", verified: true, lotId: "eu1", grams: 40_000 },
      { group: "A", verified: false, lotId: "r1", grams: 25_000 },
      { group: "A", verified: false, lotId: null, grams: 5_000 },
    ],
    lots,
  );
  const byName = (name: string) => nodes.findIndex((n) => n.name === name);

  it("orders groups, then verification, then lots", () => {
    expect(nodes.map((n) => n.name)).toEqual(["A", "B", "Kebun terverifikasi", "Kebun belum lolos", "EU-1", "REG-1", "Belum masuk lot"]);
  });

  it("sums kilograms per link and per node", () => {
    const link = (a: string, b: string) => links.find((l) => l.source === byName(a) && l.target === byName(b));
    expect(link("A", "Kebun terverifikasi")?.value).toBe(40);
    expect(link("Kebun terverifikasi", "EU-1")?.value).toBe(100);
    expect(link("Kebun belum lolos", "REG-1")?.value).toBe(25);
    expect(nodes[byName("A")].kg).toBe(70);
    expect(nodes[byName("Kebun belum lolos")].kg).toBe(30);
    expect(nodes[byName("EU-1")].kg).toBe(100);
  });

  it("marks every link that carries unverified deliveries as blocked", () => {
    const blocked = links.filter((l) => l.blocked).map((l) => [nodes[l.source].name, nodes[l.target].name]);
    expect(blocked).toEqual([
      ["A", "Kebun belum lolos"],
      ["Kebun belum lolos", "REG-1"],
      ["Kebun belum lolos", "Belum masuk lot"],
    ]);
  });

  it("keeps every kilogram: group outflow equals lot inflow", () => {
    const total = (kinds: string[]) => nodes.filter((n) => kinds.includes(n.kind)).reduce((s, n) => s + n.kg, 0);
    expect(total(["group"])).toBe(130);
    expect(total(["eu", "reguler", "none"])).toBe(130);
  });
});
