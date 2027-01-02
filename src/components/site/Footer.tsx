import { Link } from "@tanstack/react-router";
import { Logo } from "./Header";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { COUNTER_GREETING, WHATSAPP_LOCAL, waLink } from "@/lib/whatsapp";
import { Instagram } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-charcoal text-charcoal-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 grid-cols-2 md:grid-cols-4 md:py-16">
        <div className="col-span-2 space-y-4 md:col-span-1">
          <Logo light size="lg" />
          <p className="text-sm text-charcoal-foreground/70">Freshness You Can Taste. Quality You Can Trust.</p>
          <div className="flex flex-wrap gap-3 text-sm font-semibold">
            <a href="https://www.instagram.com/mwanainchi_butchery/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-charcoal-foreground/25 px-3 py-2 hover:bg-charcoal-foreground/10"><Instagram className="h-4 w-4" />Instagram</a>
            <a href="https://www.tiktok.com/@mwanainchi_butchery" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-charcoal-foreground/25 px-3 py-2 hover:bg-charcoal-foreground/10"><span aria-hidden="true">♪</span>TikTok</a>
          </div>
        </div>
        <div>
          <h4 className="mb-3 font-display text-lg">Shop</h4>
          <ul className="space-y-2 text-sm text-charcoal-foreground/70">
            <li><Link to="/butchery">Butchery</Link></li>
            <li><Link to="/kitchen">Our Kitchen</Link></li>
            <li><Link to="/shop" search={{ q: undefined, category: "Drinks" }}>Drinks</Link></li>
            <li><Link to="/shop" search={{ q: undefined, category: undefined }}>Shop All</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-display text-lg">Account</h4>
          <ul className="space-y-2 text-sm text-charcoal-foreground/70">
            <li><Link to="/account">My Account</Link></li>
            <li><Link to="/account">Track an Order</Link></li>
            <li><Link to="/cart">Shopping Cart</Link></li>
            <li><Link to="/about">About Mwanainchi</Link></li>
          </ul>
        </div>
        <div className="col-span-2 md:col-span-1">
          <h4 className="mb-3 font-display text-lg">We deliver to</h4>
          <p className="text-sm text-charcoal-foreground/70">Utawala · Kasarani · Riruta · Embakasi East</p>
          <p className="mt-4 text-sm text-charcoal-foreground/70"><Link to="/contact" className="underline">Contact us</Link></p>
          <p className="mt-2 text-sm text-charcoal-foreground/70">
            <a href={waLink(COUNTER_GREETING)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 underline">
              <WhatsAppIcon className="h-4 w-4 text-whatsapp" /> WhatsApp {WHATSAPP_LOCAL}
            </a>
          </p>
          <p className="mt-2 text-sm text-charcoal-foreground/70">Pay by M-Pesa Paybill or cash on delivery or collection.</p>
        </div>
      </div>
      <div className="border-t border-charcoal-foreground/10 py-6 pb-24 lg:pb-6 text-center text-xs text-charcoal-foreground/50">© {new Date().getFullYear()} Mwanainchi. All rights reserved.</div>
    </footer>
  );
}
