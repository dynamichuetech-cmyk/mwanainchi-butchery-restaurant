import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { ArrowLeft, Check, Plus, Search, Send, X } from "lucide-react";
import { addonsOf, catalogQuery, effectivePrice, type Product } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { formatKES, formatQty } from "@/lib/pricing";
import {
  WHATSAPP_LOCAL,
  cartLinesToCounter,
  counterLineText,
  counterOrderMessage,
  waLink,
  type CounterLine,
} from "@/lib/whatsapp";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { cn } from "@/lib/utils";

type Msg = { id: number; from: "bot" | "you"; text: string };
type Line = { key: string; product: Product; qty: number; prep: string | null; addons: string[] };
type Step = "menu" | "order" | "ask" | "review";

let seq = 0;
const nextId = () => ++seq;

const GREETING =
  "Karibu Mwanainchi! Tell us what you'd like from the counter and we'll confirm it with you on WhatsApp.";

const qtyChoices = (p: Product) => {
  const base = p.unit === "kg" ? [0.25, 0.5, 1, 2, 5] : [1, 2, 3, 5];
  const min = p.min_qty || base[0] || 1;
  const picks = base.filter((q) => q >= min);
  return picks.length ? picks : [min];
};

export function WhatsAppWidget() {
  const { pathname } = useLocation();
  const cart = useCart();
  const { data: catalog } = useQuery(catalogQuery);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("menu");
  const [msgs, setMsgs] = useState<Msg[]>(() => [{ id: nextId(), from: "bot", text: GREETING }]);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState<Line | null>(null);
  const [source, setSource] = useState<"picker" | "cart">("picker");
  const [fulfilment, setFulfilment] = useState<"pickup" | "delivery">("pickup");
  const [area, setArea] = useState("");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [free, setFree] = useState("");
  const [query, setQuery] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const products = useMemo(() => (catalog?.products ?? []).filter((p) => p.available), [catalog]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? products.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      : products;
    return list.slice(0, 40);
  }, [products, query]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, step, draft, open]);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const say = (from: Msg["from"], text: string) => setMsgs((m) => [...m, { id: nextId(), from, text }]);
  const openWa = (message: string) => window.open(waLink(message), "_blank", "noopener,noreferrer");

  const startOrder = () => {
    say("you", "Order from the counter");
    say("bot", "Great — tap what you'd like below, set the amount and any prep you want.");
    setStep("order");
    setDraft(null);
  };
  const startAsk = (prefill: string) => {
    say("you", prefill === "" ? "Ask about prices or availability" : `Ask about delivery to my area`);
    setFree(prefill);
    setStep("ask");
  };
  const sendCart = () => {
    say("you", `Send my cart (${cart.count})`);
    say("bot", "Here it is — check the amounts, then tap Open WhatsApp and it arrives already typed out.");
    setSource("cart");
    setStep("review");
  };

  const pick = (p: Product) => {
    setDraft({
      key: `${p.id}|${Date.now()}`,
      product: p,
      qty: p.min_qty || 1,
      prep: p.prep_options?.[0] ?? null,
      addons: [],
    });
  };
  const addDraft = () => {
    if (!draft) return;
    setLines((l) => [...l, draft]);
    say("you", counterLineText({ name: draft.product.name, qty: draft.qty, unit: draft.product.unit, prep: draft.prep ?? undefined, addons: draft.addons }));
    setDraft(null);
  };
  const toReview = () => {
    say("bot", "Almost there — tell us how you'd like it and tap Open WhatsApp.");
    setSource("picker");
    setStep("review");
  };
  const sendOrder = () => {
    const reviewLines: CounterLine[] =
      source === "cart"
        ? cartLinesToCounter(cart.items)
        : lines.map((l) => ({
            name: l.product.name,
            qty: l.qty,
            unit: l.product.unit,
            prep: l.prep ?? undefined,
            addons: l.addons,
          }));
    const message = counterOrderMessage({ lines: reviewLines, fulfilment, area, name, notes });
    say("you", "Open WhatsApp with this order");
    openWa(message);
    say("bot", `Sent! If WhatsApp didn't open, tap the number ${WHATSAPP_LOCAL} and paste your order.`);
  };
  const sendFree = () => {
    const text = free.trim();
    if (!text) return;
    say("you", text);
    openWa(text);
    setFree("");
    say("bot", `WhatsApp should be open now. If not, tap ${WHATSAPP_LOCAL}.`);
  };

  const hidden = pathname.startsWith("/admin");
  const barRaised = cart.count > 0;
  const reviewLines: CounterLine[] =
    source === "cart"
      ? cartLinesToCounter(cart.items)
      : lines.map((l) => ({
          name: l.product.name,
          qty: l.qty,
          unit: l.product.unit,
          prep: l.prep ?? undefined,
          addons: l.addons,
        }));

  if (hidden) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Chat with Mwanainchi on WhatsApp"
          className={cn(
            "fixed right-4 z-50 flex items-center gap-2 rounded-full bg-whatsapp px-4 py-3.5 font-bold text-whatsapp-foreground shadow-warm transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:right-6",
            barRaised
              ? "bottom-[calc(env(safe-area-inset-bottom)+5.5rem)]"
              : "bottom-[calc(env(safe-area-inset-bottom)+1rem)]",
            "lg:bottom-6",
          )}
        >
          <WhatsAppIcon className="h-6 w-6" />
          <span className="hidden text-sm sm:inline">Order on WhatsApp</span>
        </button>
      )}

      {open && (
        <div
          ref={panel}
          tabIndex={-1}
          role="dialog"
          aria-label="Order from the Mwanainchi counter"
          className={cn(
            "fixed inset-0 z-50 flex flex-col overflow-hidden bg-background outline-none sm:inset-auto sm:right-4 sm:h-[min(560px,72vh)] sm:w-[380px] sm:rounded-3xl sm:border sm:bg-card lg:right-6",
            barRaised
              ? "sm:bottom-[calc(env(safe-area-inset-bottom)+5.5rem)]"
              : "sm:bottom-[calc(env(safe-area-inset-bottom)+1rem)]",
            "lg:bottom-6",
          )}
        >
          <div className="flex items-center gap-3 bg-whatsapp px-4 py-3 text-whatsapp-foreground">
            <WhatsAppIcon className="h-6 w-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-bold leading-tight">Mwanainchi Counter</p>
              <p className="truncate text-xs opacity-80">Replies fast · {WHATSAPP_LOCAL}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp chat"
              className="rounded-full p-1.5 hover:bg-whatsapp-foreground/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div ref={scroller} className="flex flex-1 flex-col overflow-y-auto px-3 py-3">
            <div className="mt-auto space-y-2">
            {msgs.map((m) => (
              <p
                key={m.id}
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm",
                  m.from === "bot"
                    ? "rounded-bl-sm bg-muted text-foreground"
                    : "ml-auto rounded-br-sm bg-whatsapp text-whatsapp-foreground",
                )}
              >
                {m.text}
              </p>
            ))}
            </div>
          </div>

          <div className="border-t bg-card px-3 py-3">
            {step === "menu" && (
              <div className="flex flex-col gap-2">
                <ChatChip onClick={startOrder}>Order from the counter</ChatChip>
                <ChatChip onClick={() => startAsk("")}>Ask about a cut or price</ChatChip>
                <ChatChip onClick={() => startAsk("Hello Mwanainchi, do you deliver to ")}>
                  Ask about delivery to my area
                </ChatChip>
                {cart.count > 0 && (
                  <ChatChip onClick={sendCart}>Send my cart ({cart.count} item{cart.count > 1 ? "s" : ""})</ChatChip>
                )}
              </div>
            )}

            {step === "order" && !draft && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-full border px-3">
                  <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search beef, choma, juice…"
                    aria-label="Search products"
                    className="w-full bg-transparent py-2 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setStep("menu");
                      setQuery("");
                    }}
                    aria-label="Back to chat options"
                    className="shrink-0 rounded-full p-1 hover:bg-muted"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </div>
                <ul className="max-h-56 space-y-1 overflow-y-auto">
                  {shown.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => pick(p)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{p.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {p.category} · {formatKES(effectivePrice(p))}
                            {p.unit === "kg" ? "/kg" : `/${p.unit}`}
                          </span>
                        </span>
                        <Plus className="h-4 w-4 shrink-0 text-whatsapp" />
                      </button>
                    </li>
                  ))}
                  {!shown.length && <li className="px-3 py-2 text-sm text-muted-foreground">Nothing matched that search.</li>}
                </ul>
                {!!lines.length && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">
                      {lines.length} item{lines.length > 1 ? "s" : ""} added
                    </span>
                    <button
                      type="button"
                      onClick={toReview}
                      className="rounded-full bg-charcoal px-4 py-2 text-sm font-bold text-charcoal-foreground"
                    >
                      Review order
                    </button>
                  </div>
                )}
              </div>
            )}

            {step === "order" && draft && (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{draft.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatKES(effectivePrice(draft.product))}
                      {draft.product.unit === "kg" ? "/kg" : `/${draft.product.unit}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    aria-label="Cancel this item"
                    className="rounded-full p-1 hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">How much?</p>
                  <div className="flex flex-wrap gap-1.5">
                    {qtyChoices(draft.product).map((q) => (
                      <button
                        key={q}
                        type="button"
                        aria-pressed={draft.qty === q}
                        onClick={() => setDraft({ ...draft, qty: q })}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-sm",
                          draft.qty === q ? "border-whatsapp bg-whatsapp text-whatsapp-foreground" : "hover:border-charcoal",
                        )}
                      >
                        {formatQty(q, draft.product.unit)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={draft.product.min_qty || 0.25}
                    step={draft.product.step || 0.25}
                    value={draft.qty}
                    onChange={(e) => setDraft({ ...draft, qty: Math.max(0, Number(e.target.value) || 0) })}
                    aria-label={`Quantity in ${draft.product.unit}`}
                    className="mt-2 w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:border-whatsapp"
                  />
                </div>

                {!!draft.product.prep_options?.length && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Preparation</p>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.product.prep_options.map((o) => (
                        <button
                          key={o}
                          type="button"
                          aria-pressed={draft.prep === o}
                          onClick={() => setDraft({ ...draft, prep: draft.prep === o ? null : o })}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-sm",
                            draft.prep === o ? "border-whatsapp bg-whatsapp text-whatsapp-foreground" : "hover:border-charcoal",
                          )}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!!addonsOf(draft.product).length && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Extras</p>
                    <div className="flex flex-wrap gap-1.5">
                      {addonsOf(draft.product).map((a) => (
                        <button
                          key={a.name}
                          type="button"
                          aria-pressed={draft.addons.includes(a.name)}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              addons: draft.addons.includes(a.name)
                                ? draft.addons.filter((x) => x !== a.name)
                                : [...draft.addons, a.name],
                            })
                          }
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-sm",
                            draft.addons.includes(a.name)
                              ? "border-whatsapp bg-whatsapp text-whatsapp-foreground"
                              : "hover:border-charcoal",
                          )}
                        >
                          {a.name} +{formatKES(a.price)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={addDraft}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-whatsapp px-4 py-2.5 font-bold text-whatsapp-foreground"
                >
                  <Check className="h-4 w-4" /> Add to order
                </button>
              </div>
            )}

            {step === "ask" && (
              <div className="space-y-2">
                <textarea
                  value={free}
                  onChange={(e) => setFree(e.target.value)}
                  rows={3}
                  maxLength={600}
                  placeholder="Type your question — it opens in WhatsApp ready to send."
                  aria-label="Your message"
                  className="w-full resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:border-whatsapp"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep("menu")}
                    aria-label="Back to chat options"
                    className="rounded-full border px-3 py-2 text-sm hover:bg-muted"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={sendFree}
                    disabled={!free.trim()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-whatsapp px-4 py-2 font-bold text-whatsapp-foreground disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" /> Send on WhatsApp
                  </button>
                </div>
              </div>
            )}

            {step === "review" && (
              <div className="max-h-[52vh] space-y-3 overflow-y-auto pb-1 sm:max-h-none">
                <ul className="space-y-1 text-sm">
                  {reviewLines.map((l, i) => (
                    <li key={`${l.name}-${i}`} className="rounded-xl bg-muted px-3 py-2">
                      {counterLineText(l, i)}
                    </li>
                  ))}
                  {!reviewLines.length && <li className="px-3 py-2 text-muted-foreground">Nothing added yet.</li>}
                </ul>

                <div className="flex flex-wrap gap-1.5">
                  {(["pickup", "delivery"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      aria-pressed={fulfilment === f}
                      onClick={() => setFulfilment(f)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm",
                        fulfilment === f ? "border-whatsapp bg-whatsapp text-whatsapp-foreground" : "hover:border-charcoal",
                      )}
                    >
                      {f === "pickup" ? "Pickup at the counter" : "Deliver to me"}
                    </button>
                  ))}
                </div>

                {fulfilment === "delivery" && (
                  <input
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    maxLength={80}
                    placeholder="Your area / estate"
                    aria-label="Delivery area"
                    className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:border-whatsapp"
                  />
                )}
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  placeholder="Your name (optional)"
                  aria-label="Your name"
                  className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:border-whatsapp"
                />
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  maxLength={400}
                  placeholder="Anything else? e.g. pack separately, ready by 6pm"
                  aria-label="Order notes"
                  className="w-full resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:border-whatsapp"
                />

                <button
                  type="button"
                  onClick={sendOrder}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-whatsapp px-4 py-2.5 font-bold text-whatsapp-foreground"
                >
                  <WhatsAppIcon className="h-4 w-4" /> Open WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setStep("menu")}
                  className="w-full rounded-full px-4 py-2 text-sm hover:bg-muted"
                >
                  Back to chat options
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function ChatChip({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-2 rounded-full border border-whatsapp/40 bg-whatsapp/5 px-4 py-2.5 text-left text-sm font-semibold hover:bg-whatsapp/15"
    >
      {children}
      <Send className="h-4 w-4 shrink-0 text-whatsapp" />
    </button>
  );
}
