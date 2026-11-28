import { describe, expect, it } from "vitest";
import {
  COUNTER_GREETING,
  WHATSAPP_INTL,
  WHATSAPP_LOCAL,
  cartLinesToCounter,
  counterLineText,
  counterOrderMessage,
  waLink,
} from "./whatsapp";

describe("WhatsApp counter channel", () => {
  it("uses the counter number 0797 216 294 in international form", () => {
    expect(WHATSAPP_LOCAL).toBe("0797 216 294");
    expect(WHATSAPP_INTL).toBe("254797216294");
  });

  it("opens wa.me with the message pre-filled", () => {
    expect(waLink("Hello")).toBe("https://wa.me/254797216294?text=Hello");
    expect(waLink("Beef mince 500g")).toBe("https://wa.me/254797216294?text=Beef%20mince%20500g");
  });

  it("greets with a counter order line", () => {
    expect(COUNTER_GREETING).toContain("order from the counter");
  });

  it("writes one readable line per item", () => {
    expect(counterLineText({ name: "Lean Beef Mince", qty: 0.5, unit: "kg", prep: "Mince" }, 0)).toBe(
      "1. Lean Beef Mince — 500 g, Mince",
    );
    expect(counterLineText({ name: "Goat Meat", qty: 1, unit: "kg", prep: "Cubes", addons: ["Extra bones"] }, 1)).toBe(
      "2. Goat Meat — 1 kg, Cubes, Extra bones",
    );
  });

  it("builds a pickup order message", () => {
    const msg = counterOrderMessage({
      lines: [
        { name: "Lean Beef Mince", qty: 0.5, unit: "kg", prep: "Mince" },
        { name: "Beef Nyama Choma", qty: 2, unit: "portion", addons: ["Ugali", "Chips"] },
      ],
      fulfilment: "pickup",
      name: "Jane",
      notes: "Ready by 6pm",
    });
    expect(msg).toContain("1. Lean Beef Mince — 500 g, Mince");
    expect(msg).toContain("2. Beef Nyama Choma — 2 portions, Ugali, Chips");
    expect(msg).toContain("Pickup at your counter");
    expect(msg).toContain("Name: Jane");
    expect(msg).toContain("Notes: Ready by 6pm");
    expect(msg).not.toContain("Deliver");
  });

  it("builds a delivery order message with the area", () => {
    const msg = counterOrderMessage({
      lines: [{ name: "Goat Meat", qty: 1, unit: "kg" }],
      fulfilment: "delivery",
      area: "Kasarani",
    });
    expect(msg).toContain("Deliver to Kasarani");
    expect(msg).not.toContain("Pickup");
  });

  it("carries cart lines across, including prep and extras", () => {
    const msg = counterOrderMessage({
      lines: cartLinesToCounter([
        { name: "Mwanainchi Beef Burger", qty: 2, unit: "portion", prep: undefined, addons: ["Extra cheese"], notes: "No onions" },
      ]),
      fulfilment: "pickup",
    });
    expect(msg).toContain("1. Mwanainchi Beef Burger — 2 portions, Extra cheese (No onions)");
  });
});

import { deviceWaLink } from "./whatsapp";
describe("deviceWaLink", () => {
  const href = "https://wa.me/254797216294?text=Beef%20mince";
  it("opens WhatsApp Web on computers", () => {
    expect(deviceWaLink(href, "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(
      "https://web.whatsapp.com/send?phone=254797216294&text=Beef%20mince");
  });
  it("opens the WhatsApp app on phones", () => {
    expect(deviceWaLink(href, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)")).toBe(
      "whatsapp://send?phone=254797216294&text=Beef%20mince");
  });
});
