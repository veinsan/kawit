import { describe, expect, it } from "vitest";
import { matchesQuery, parseListQuery } from "./list-query";

describe("parseListQuery", () => {
  it("accepts a known status in any case and trims the search", () => {
    expect(parseListQuery({ status: "merah", q: "  Agus " })).toEqual({ status: "MERAH", q: "Agus" });
  });
  it("drops unknown statuses and repeated params", () => {
    expect(parseListQuery({ status: "UNGU", q: ["a", "b"] })).toEqual({ status: null, q: "" });
  });
});

describe("matchesQuery", () => {
  const q = { status: "BIRU" as const, q: "malabar" };
  it("needs both the status and the text", () => {
    expect(matchesQuery(q, "BIRU", ["Kebun Leuweung Malabar", "Pak Asep"])).toBe(true);
    expect(matchesQuery(q, "HIJAU", ["Kebun Leuweung Malabar"])).toBe(false);
    expect(matchesQuery(q, "BIRU", ["Kebun Cibeureum", null])).toBe(false);
  });
  it("matches everything without a filter", () => {
    expect(matchesQuery({ status: null, q: "" }, null, [])).toBe(true);
  });
});
