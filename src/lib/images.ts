import hero from "@/assets/hero.jpg";
import beef from "@/assets/beef.jpg";
import chicken from "@/assets/chicken.jpg";
import burger from "@/assets/burger.jpg";
import fish from "@/assets/fish.jpg";
import pork from "@/assets/pork.jpg";
import platter from "@/assets/platter.jpg";
import drinks from "@/assets/drinks.jpg";
import beefMince from "@/assets/beef-mince-optimized.webp.asset.json";
import beefRibs from "@/assets/beef-ribs-optimized.webp.asset.json";
import freshTilapia from "@/assets/fresh-tilapia-optimized.webp.asset.json";
import goatShoulder from "@/assets/goat-shoulder-optimized.webp.asset.json";
import goatRibs from "@/assets/goat-ribs-optimized.webp.asset.json";
import lambChops from "@/assets/lamb-chops-optimized.webp.asset.json";
import chickenDrumsticks from "@/assets/chicken-drumsticks-optimized.webp.asset.json";
import beefCuts from "@/assets/beef-cuts-optimized.webp.asset.json";
import porkCuts from "@/assets/pork-cuts-optimized.webp.asset.json";
import chickenCuts from "@/assets/chicken-cuts-optimized.webp.asset.json";
import fishCuts from "@/assets/fish-cuts-optimized.webp.asset.json";
import goatCuts from "@/assets/goat-cuts-optimized.webp.asset.json";
import wholeChicken from "@/assets/whole-chicken-optimized.webp.asset.json";

export const images: Record<string, string> = {
  hero, beef, chicken, burger, fish, pork, platter, drinks,
  "beef-mince": beefMince.url,
  "beef-ribs": beefRibs.url,
  "fresh-tilapia": freshTilapia.url,
  "goat-shoulder": goatShoulder.url,
  "goat-ribs": goatRibs.url,
  "lamb-chops": lambChops.url,
  "chicken-drumsticks": chickenDrumsticks.url,
  "beef-cuts": beefCuts.url, "pork-cuts": porkCuts.url, "chicken-cuts": chickenCuts.url,
  "fish-cuts": fishCuts.url, "goat-cuts": goatCuts.url, "whole-chicken": wholeChicken.url,
};
/** Bundled key, or a full URL for an uploaded photo (signed by getCatalog). */
export const img = (key: string) => (/^https?:\/\//.test(key) ? key : images[key] ?? beef);
export const UPLOAD_PREFIX = "upload:";
