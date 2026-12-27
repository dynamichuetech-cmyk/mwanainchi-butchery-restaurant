import home from "@/assets/counter-preparation-poster.jpg.asset.json";
import butchery from "@/assets/beef-ribs.png.asset.json";
import kitchen from "@/assets/platter.jpg";
import shop from "@/assets/whole-chicken.jpg.asset.json";
import about from "@/assets/hero.jpg";
import contact from "@/assets/mwanainchi-logo.png.asset.json";
import cart from "@/assets/burger.jpg";
import auth from "@/assets/beef-mince.png.asset.json";
import reset from "@/assets/drinks.jpg";
import admin from "@/assets/goat-shoulder.webp.asset.json";
import dashboard from "@/assets/beef-cuts.jpg.asset.json";
import riders from "@/assets/chicken-cuts.jpg.asset.json";
import account from "@/assets/lamb-chops.png.asset.json";
import checkout from "@/assets/fresh-tilapia.jpg.asset.json";
import order from "@/assets/chicken-drumsticks.jpeg.asset.json";
import deliveries from "@/assets/goat-ribs.webp.asset.json";
import profile from "@/assets/fish-cuts.jpg.asset.json";
import status from "@/assets/goat-cuts.jpg.asset.json";

export const pageShareImages = {
  home: home.url, butchery: butchery.url, kitchen, shop: shop.url, about,
  contact: contact.url, cart, auth: auth.url, reset, admin: admin.url,
  dashboard: dashboard.url, riders: riders.url, account: account.url,
  checkout: checkout.url, order: order.url, deliveries: deliveries.url,
  profile: profile.url, status: status.url,
};

export function shareImageMeta(page: keyof typeof pageShareImages, origin: unknown) {
  if (typeof origin !== "string" || !/^https?:\/\//.test(origin)) return [];
  const image = new URL(pageShareImages[page], origin).href;
  return [
    { property: "og:image", content: image },
    { property: "og:image:alt", content: `Mwanainchi — ${page === "home" ? "Fresh Cuts. Hot Choma. Delivered." : page}` },
    { name: "twitter:image", content: image },
  ];
}