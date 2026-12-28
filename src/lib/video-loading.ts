export type VideoConnection = { saveData?: boolean; effectiveType?: string };

/** Prefer the poster on constrained connections; explicit Play still works. */
export function shouldAutoloadVideo(connection?: VideoConnection, reducedMotion = false) {
  return !reducedMotion && !connection?.saveData &&
    !["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "");
}