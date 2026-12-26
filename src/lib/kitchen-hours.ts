/** Kitchen hours are daily, in Nairobi time, including overnight service. */
export function kitchenIsOpen(open: string, close: string, now: Date): boolean | null {
  const minutes = (time: string) => {
    const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(time);
    if (!match) return null;
    const h = Number(match[1]), m = Number(match[2]);
    return h < 24 && m < 60 ? h * 60 + m : null;
  };
  const start = minutes(open), end = minutes(close);
  if (start === null || end === null) return null;
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Nairobi", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const current = Number(parts.find(p => p.type === "hour")?.value) * 60 + Number(parts.find(p => p.type === "minute")?.value);
  if (start === end) return true;
  return start < end ? current >= start && current < end : current >= start || current < end;
}