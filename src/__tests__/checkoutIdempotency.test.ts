import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

describe('Checkout idempotency wiring', () => {
  it('attaches stable Idempotency-Key header on order creation and verify without isPlacingOrderRef', () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, '../pages/CheckoutPage.tsx'),
      'utf-8',
    );
    expect(src).toContain("'Idempotency-Key': idempotencyKey");
    expect(src).not.toContain('isPlacingOrderRef');
  });
});
