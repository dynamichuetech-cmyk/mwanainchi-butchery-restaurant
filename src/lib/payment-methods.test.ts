import { describe, expect, it } from 'vitest';
import { PAYMENT_METHODS, paymentMethodSchema } from './payment-methods';

describe('checkout payment methods', () => {
  it('offers only methods the shop can settle', () => {
    expect([...PAYMENT_METHODS]).toEqual(['paybill', 'cash']);
  });

  it('rejects card and automatic M-Pesa prompts that have no payment provider', () => {
    expect(paymentMethodSchema.safeParse('paybill').success).toBe(true);
    expect(paymentMethodSchema.safeParse('cash').success).toBe(true);
    expect(paymentMethodSchema.safeParse('mpesa').success).toBe(false);
    expect(paymentMethodSchema.safeParse('card').success).toBe(false);
  });
});
