import { shareImageMeta } from "@/lib/share-images";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, BadgeCheck, Beef, Flame, Truck, ShieldCheck, Leaf, Smartphone, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { catalogQuery, useCatalog } from "@/lib/catalog";
import { ProductGrid } from "@/components/site/ProductGrid";
import { PreparationHero } from "@/components/site/PreparationHero";
import { img } from "@/lib/images";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: ({ matches }) => ({
    meta: [...shareImageMeta("home", matches[0]?.context.shareOrigin),
      { title: "Mwanainchi — Fresh Cuts. Bold Flavours. Delivered." },
      { name: "description", content: "Fresh meat, quality groceries and delicious prepared meals from Mwanainchi, delivered across Nairobi." },
      { property: "og:title", content: "Mwanainchi — Fresh Cuts. Bold Flavours. Delivered." },
      { property: "og:description", content: "Butchery, Our Kitchen and groceries in one place. Pay with M-Pesa Paybill or cash." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  component: Home,
});

const CATS = [
  { label: "Beef", key: "beef-cuts", to: "/butchery" as const, cat: "Beef" },
  { label: "Goat & Lamb", key: "goat-cuts", to: "/butchery" as const, cat: "Goat & Lamb" },
  { label: "Pork", key: "pork-cuts", to: "/butchery" as const, cat: "Pork" },
  { label: "Kienyeji Chicken", key: "chicken-cuts", to: "/butchery" as const, cat: "Kienyeji Chicken" },
  { label: "Fish", key: "fish-cuts", to: "/butchery" as const, cat: "Fish" },
  { label: "Drinks", key: "drinks", to: "/shop" as const, cat: "Drinks" },
  { label: "Prepared Meals", key: "platter", to: "/kitchen" as const, cat: undefined },
];

const CREAM = "bg-background text-foreground";
const DARK = "bg-charcoal text-charcoal-foreground";
const WRAP = "mx-auto max-w-7xl px-4 py-12 sm:py-20";

function Home() {
  const { products } = useCatalog();
  const best = products.filter((p) => p.bestseller && p.section !== "kitchen").slice(0, 4);
  const offers = products.filter((p) => p.promo_price != null).slice(0, 4);
  const halal = products.filter((p) => p.halal && p.section === "butchery" && p.available).slice(0, 8);
  const meals = products.filter((p) => p.section === "kitchen" && p.featured).slice(0, 4);

  return (
    <>
      <PreparationHero />

      <section className={CREAM}>
        <div className="border-b">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 text-sm font-bold sm:grid-cols-4">
            {[[BadgeCheck, "Halal beef, goat, lamb, chicken & fish"], [Beef, "Cut fresh daily"], [Truck, "Same-day delivery"], [Smartphone, "Pay your way"]].map(([I, t]) => {
              const Icon = I as typeof Beef;
              return <div key={t as string} className="flex items-center gap-2"><Icon className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0">{t as string}</span></div>;
            })}
          </div>
        </div>
        <div className={WRAP}>
          <SectionHead eyebrow="Browse" title="Shop by category" />
          <div className="overflow-hidden pb-2 [container-type:inline-size]"><div className="category-sway flex w-max gap-3 sm:gap-4">
            {CATS.map((c) => (
              <Link key={c.label} to={c.to} search={{ category: c.cat, ...(c.to === "/shop" ? { q: undefined } : {}) } as never}
                className="group relative aspect-[3/4] w-36 shrink-0 overflow-hidden rounded-2xl sm:w-48 lg:w-56">
                <img src={img(c.key)} alt={c.label} loading="lazy" decoding="async" width={600} height={800} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 to-transparent" />
                <span className="absolute bottom-3 left-3 right-3 font-display text-lg font-bold text-charcoal-foreground">{c.label}</span>
              </Link>
            ))}
          </div></div>
        </div>
      </section>

      <section className={DARK}>
        <div className={WRAP}>
          <SectionHead eyebrow="Customer favourites" title="Bestsellers" link={{ to: "/butchery", label: "Visit the butchery" }} dark />
          <ProductGrid products={best} />
        </div>
      </section>

      <section className={CREAM}>
        <div className={WRAP}>
          <div className="mb-6 flex flex-col gap-4 sm:mb-10 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="sticker mb-3 bg-halal text-halal-foreground"><BadgeCheck className="h-4 w-4" />Halal certified</span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl">Halal cuts you can trust</h2>
            </div>
            <p className="max-w-md text-muted-foreground">Beef, goat, lamb, kienyeji chicken and fish — slaughtered and handled the Halal way. Look for the green badge.</p>
          </div>
          <ProductGrid products={halal} />
        </div>
      </section>

      <section className={`theme-kitchen ${DARK}`}>
        <div className={WRAP}>
          <div className="mb-10 grid items-end gap-6 md:grid-cols-2">
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="sticker bg-primary text-primary-foreground">Our Kitchen</span>
                <span className="sticker bg-mustard text-mustard-foreground"><Flame className="h-3.5 w-3.5" />Hot off the grill</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl">Off the grill, <span className="text-mustard">onto your table.</span></h2>
            </div>
            <p className="text-charcoal-foreground/75">Nyama choma, grilled kienyeji chicken, burgers and family platters — cooked to order for delivery, collection or a time that suits you.</p>
          </div>
          <ProductGrid products={meals} />
          <Button asChild size="lg" className="mt-10 rounded-full px-8 font-bold"><Link to="/kitchen" search={{ category: undefined }}>Order from Our Kitchen</Link></Button>
        </div>
      </section>

      <section className={CREAM}>
        <div className={WRAP}>
          <SectionHead eyebrow="This week" title="Special offers" link={{ to: "/shop", label: "See all products" }} />
          <ProductGrid products={offers} />
        </div>
      </section>

      <section className={DARK}>
        <div className={WRAP}>
          <SectionHead eyebrow="Simple as that" title="How ordering works" dark />
          <div className="grid grid-cols-2 gap-6 sm:gap-8 md:grid-cols-4">
            {["Choose your cuts or meals", "Pick weight, prep & extras", "Pay with M-Pesa Paybill or cash", "Track your rider to your door"].map((s, i) => (
              <div key={s} className="border-t border-charcoal-foreground/20 pt-4">
                <span className="font-display text-4xl font-extrabold text-charcoal-foreground/35 sm:text-6xl">0{i + 1}</span>
                <p className="mt-2 text-lg font-semibold">{s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={CREAM}>
        <div className={WRAP}>
          <SectionHead eyebrow="The Mwanainchi promise" title="Why choose Mwanainchi?" />
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4">
            {[
              { i: Beef, t: "Cut fresh daily", d: "Every order is cut and weighed by our butchers on the day." },
              { i: Leaf, t: "Locally sourced", d: "Grass-fed beef, local goat and true kienyeji chicken." },
              { i: Truck, t: "Our own riders", d: "Delivered by the Mwanainchi team, tracked live." },
              { i: ShieldCheck, t: "Pay your way", d: "M-Pesa Paybill or cash on delivery." },
            ].map(({ i: I, t, d }) => (
              <div key={t} className="rounded-2xl border bg-card p-4 sm:p-6">
                <I className="mb-4 h-8 w-8 text-primary" />
                <h3 className="mb-1 text-base sm:mb-2 sm:text-xl">{t}</h3>
                <p className="text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={DARK}>
        <div className={WRAP}>
          <SectionHead eyebrow="Reviews" title="Loved across Nairobi" dark />
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { q: "The goat choma is the best in Utawala. Delivered hot and on time.", n: "Wanjiru K.", a: "Utawala" },
              { q: "I order my weekly beef here — always fresh, always exactly the weight I asked for.", n: "Brian O.", a: "Embakasi East" },
              { q: "The family platter fed all of us with leftovers. Paying by M-Pesa was easy.", n: "Faith M.", a: "Kasarani" },
            ].map((t) => (
              <figure key={t.n} className="rounded-2xl bg-card p-6 text-card-foreground sm:p-8">
                <div className="mb-4 flex gap-1 text-primary">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
                <blockquote className="font-display text-xl font-semibold leading-snug">“{t.q}”</blockquote>
                <figcaption className="mt-4 text-sm text-muted-foreground">{t.n} · {t.a}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <Newsletter />
    </>
  );
}

function SectionHead({ eyebrow, title, link, dark }: { eyebrow: string; title: string; link?: { to: "/butchery" | "/shop"; label: string }; dark?: boolean }) {
  return (
    <div className="mb-6 flex items-end sm:mb-10 justify-between gap-4">
      <div>
        <p className="sticker mb-3 bg-primary text-primary-foreground">{eyebrow}</p>
        <h2 className="text-3xl sm:text-4xl md:text-5xl">{title}</h2>
      </div>
      {link && <Link to={link.to} search={{ category: undefined, q: undefined } as never} className={`hidden items-center gap-1 font-semibold underline-offset-4 hover:underline md:flex ${dark ? "text-charcoal-foreground" : "text-primary"}`}>{link.label} <ArrowRight className="h-4 w-4" /></Link>}
    </div>
  );
}

function Newsletter() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) { toast.error("Please enter a valid email"); return; }
    setBusy(true);
    const { error } = await supabase.from("contact_messages").insert({ name: "Newsletter", email: email.trim(), message: "Newsletter signup", kind: "newsletter" });
    setBusy(false);
    if (error) { toast.error("Could not subscribe, please try again"); return; }
    setEmail("");
    toast.success("You're on the list! Watch out for fresh offers.");
  };
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:py-20">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-charcoal p-6 sm:p-10 text-charcoal-foreground md:flex-row md:items-center md:p-14">
        <div>
          <Smartphone className="mb-3 h-8 w-8" />
          <h2 className="text-3xl font-bold md:text-4xl">Get weekly offers first</h2>
          <p className="mt-2 opacity-80">Fresh deals on cuts and meals, straight to your inbox.</p>
        </div>
        <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
            className="min-w-0 flex-1 rounded-full bg-card px-5 py-3 text-card-foreground outline-none" />
          <Button disabled={busy} className="rounded-full px-6 font-bold">Subscribe</Button>
        </form>
      </div>
    </section>
  );
}
