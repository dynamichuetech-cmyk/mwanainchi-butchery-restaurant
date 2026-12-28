import { describe, expect, it } from "vitest";
import { shouldAutoloadVideo } from "./video-loading";

describe("homepage video loading", () => {
  it("keeps Data Saver visitors on the poster", () => {
    expect(shouldAutoloadVideo({ saveData: true, effectiveType: "4g" })).toBe(false);
  });
  it("does not download automatically on slow mobile connections", () => {
    for (const effectiveType of ["slow-2g", "2g", "3g"]) {
      expect(shouldAutoloadVideo({ effectiveType })).toBe(false);
    }
  });
  it("keeps reduced-motion visitors on the poster", () => {
    expect(shouldAutoloadVideo(undefined, true)).toBe(false);
  });
  it("allows normal playback on fast or unreported connections", () => {
    expect(shouldAutoloadVideo({ effectiveType: "4g" })).toBe(true);
    expect(shouldAutoloadVideo()).toBe(true);
  });
});