import { describe, expect, it } from "vitest";
import { distanceMeters, plotAnchor, requestMessage, whatsappUrl } from "./evidence-request";

describe("requestMessage", () => {
  it("lists every checklist item and tells the farmer where to answer", () => {
    const text = requestMessage("Kebun Leuweung Malabar", ["Foto agroforestri", "Perjanjian LMDH"]);
    expect(text).toBe(
      "Mohon kirim bukti untuk Kebun Leuweung Malabar:\n- Foto agroforestri\n- Perjanjian LMDH\n" +
        "Buka Kawit, menu Pesan, lalu tekan Kirim bukti saat berada di kebun.",
    );
  });
});

describe("whatsappUrl", () => {
  it("prefills the text for the farmer's number", () => {
    expect(whatsappUrl("+62 812-3456", "Halo & salam")).toBe("https://wa.me/628123456?text=Halo%20%26%20salam");
  });
  it("lets the sender pick the chat when there is no number", () => {
    expect(whatsappUrl(null, "a b")).toBe("https://wa.me/?text=a%20b");
  });
});

describe("plotAnchor and distanceMeters", () => {
  it("uses the point of a point plot", () => {
    expect(plotAnchor({ type: "Point", coordinates: [107.6, -7.2] })).toEqual([107.6, -7.2]);
  });
  it("averages polygon vertices without the closing vertex", () => {
    const square = [[[107, -7], [108, -7], [108, -8], [107, -8], [107, -7]]];
    expect(plotAnchor({ type: "Polygon", coordinates: square })).toEqual([107.5, -7.5]);
  });
  it("measures 0.001 degree of latitude as about 111 m", () => {
    expect(distanceMeters([107.6, -7.2], [107.6, -7.201])).toBeCloseTo(111.2, 0);
  });
});
