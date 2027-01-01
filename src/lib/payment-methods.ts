import { z } from "zod";

// Only methods the shop can actually settle are offered: Paybill is confirmed by an admin, cash on handover.
export const PAYMENT_METHODS = ["paybill", "cash"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
