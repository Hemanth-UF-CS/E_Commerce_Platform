import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';

process.env.RAZORPAY_KEY_SECRET = 'test_secret';
const { isValidRazorpaySignature } = await import('../utils/razorpay.js');
const { calcPrices } = await import('../utils/pricing.js');

const sign = (o, p) =>
  crypto.createHmac('sha256', 'test_secret').update(`${o}|${p}`).digest('hex');

test('accepts a correctly signed payment', () => {
  assert.equal(isValidRazorpaySignature('order_1', 'pay_1', sign('order_1', 'pay_1')), true);
});

test('rejects a signature for a different payment', () => {
  assert.equal(isValidRazorpaySignature('order_1', 'pay_2', sign('order_1', 'pay_1')), false);
});

test('rejects missing or malformed signatures', () => {
  assert.equal(isValidRazorpaySignature('order_1', 'pay_1', undefined), false);
  assert.equal(isValidRazorpaySignature('order_1', 'pay_1', 'abc'), false);
  assert.equal(isValidRazorpaySignature('', 'pay_1', sign('', 'pay_1')), false);
});

test('prices are computed from item price and quantity', () => {
  assert.deepEqual(calcPrices([{ price: 40, qty: 2 }]), {
    itemsPrice: 80,
    shippingPrice: 10,
    taxPrice: 12,
    totalPrice: 102
  });
  assert.equal(calcPrices([{ price: 60, qty: 2 }]).shippingPrice, 0);
});
