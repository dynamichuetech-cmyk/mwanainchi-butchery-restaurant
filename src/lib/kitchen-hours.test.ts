import { describe, it, expect } from "vitest";
import { kitchenIsOpen } from "./kitchen-hours";

describe("live kitchen hours", () => {
  it("opens at the configured Nairobi opening time", () => {
    expect(kitchenIsOpen("10:00:00", "22:00:00", new Date("2026-12-26T07:00:00Z"))).toBe(true);
    expect(kitchenIsOpen("10:00:00", "22:00:00", new Date("2026-12-26T06:59:00Z"))).toBe(false);
  });
  it("closes at the configured closing time", () => {
    expect(kitchenIsOpen("10:00", "22:00", new Date("2026-12-26T19:00:00Z"))).toBe(false);
  });
  it("supports a service window crossing midnight", () => {
    expect(kitchenIsOpen("18:00", "02:00", new Date("2026-12-26T22:00:00Z"))).toBe(true);
    expect(kitchenIsOpen("18:00", "02:00", new Date("2026-12-26T10:00:00Z"))).toBe(false);
  });
  it("does not invent hours when settings are invalid", () => {
    expect(kitchenIsOpen("", "25:00", new Date())).toBe(null);
  });
});