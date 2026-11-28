import { formatQty } from "./pricing";

/** The counter number as customers see it. */
export const WHATSAPP_LOCAL = "0797 216 294";
/** The same number in international form, for wa.me links. */
export const WHATSAPP_INTL = "254797216294";

/** Opening line used by the header/footer buttons. */
export const COUNTER_GREETING = "Hello Mwanainchi! I'd like to order from the counter.";

/** A wa.me link that opens WhatsApp with the message already typed. */
export function waLink(message: string) {
  return `https://wa.me/${WHATSAPP_INTL}?text=${encodeURIComponent(message)}`;
}

export type CounterLine = {
  name: string;
  qty: number;
  unit: string;
  prep?: string | undefined;
  addons?: string[] | undefined;
  notes?: string | undefined;
};

export type CounterOrder = {
  lines: CounterLine[];
  fulfilment: "pickup" | "delivery";
  area?: string | undefined;
  name?: string | undefined;
  notes?: string | undefined;
};

/** Anything shaped like a cart line (the cart itself, or a picked item). */
export type CartLike = Pick<CounterLine, "name" | "qty" | "unit"> &
  Partial<Pick<CounterLine, "prep" | "addons" | "notes">>;

export const cartLinesToCounter = (items: CartLike[]): CounterLine[] =>
  items.map((i) => ({ name: i.name, qty: i.qty, unit: i.unit, prep: i.prep, addons: i.addons, notes: i.notes }));

/** One readable order line, e.g. "1. Beef Mince — 500 g, Minced". */
export function counterLineText(line: CounterLine, index = 0): string {
  const bits = [`${index + 1}. ${line.name} — ${formatQty(line.qty, line.unit)}`];
  if (line.prep) bits.push(line.prep);
  if (line.addons?.length) bits.push(line.addons.join(", "));
  let text = bits.join(", ");
  if (line.notes) text += ` (${line.notes})`;
  return text;
}

/** The full WhatsApp message for a counter order. */
export function counterOrderMessage(order: CounterOrder): string {
  const out = ["Hello Mwanainchi! I'd like to order from the counter:", ""];
  if (order.lines.length) {
    out.push(...order.lines.map((l, i) => counterLineText(l, i)));
    out.push("");
  }
  out.push(order.fulfilment === "delivery" ? `Deliver${order.area?.trim() ? ` to ${order.area.trim()}` : ""}` : "Pickup at your counter");
  if (order.name?.trim()) out.push(`Name: ${order.name.trim()}`);
  if (order.notes?.trim()) out.push(`Notes: ${order.notes.trim()}`);
  return out.join("\n");
}

/** True for phones/tablets, where WhatsApp opens in the installed app. */
export function isMobileAgent(userAgent: string): boolean {
  return /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(userAgent);
}

/**
 * Turn a wa.me link into the best link for the device:
 * phones open the WhatsApp app, computers open WhatsApp Web directly.
 */
export function deviceWaLink(href: string, userAgent: string): string {
  let url: URL;
  try { url = new URL(href); } catch { return href; }
  if (url.hostname !== "wa.me") return href;
  const phone = url.pathname.replace(/\D/g, "");
  const text = url.searchParams.get("text") ?? "";
  const params = `phone=${phone}${text ? `&text=${encodeURIComponent(text)}` : ""}`;
  return isMobileAgent(userAgent)
    ? `whatsapp://send?${params}`
    : `https://web.whatsapp.com/send?${params}`;
}
