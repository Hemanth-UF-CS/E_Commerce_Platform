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

test('verification requires a captured payment bound to the stored receipt and amount', async () => {
  const { getVerifiedCheckoutPayment } = await import('../utils/razorpay.js');
  const order = { _id: 'local-order', totalPrice: 12.34 };
  const callback = {
    razorpay_order_id: 'order_1',
    razorpay_payment_id: 'pay_1',
    razorpay_signature: sign('order_1', 'pay_1'),
  };
  const providerOrder = { id: 'order_1', receipt: order._id, amount: 1234, currency: 'INR' };
  const payment = { id: 'pay_1', order_id: 'order_1', amount: 1234, currency: 'INR', status: 'captured' };
  const provider = {
    orders: { fetch: async id => { assert.equal(id, 'order_1'); return providerOrder; } },
    payments: { fetch: async id => { assert.equal(id, 'pay_1'); return payment; } },
  };

  assert.equal(await getVerifiedCheckoutPayment(provider, order, callback), payment);

  for (const [record, field, rejected] of [
    [providerOrder, 'receipt', 'other-order'],
    [providerOrder, 'amount', 1200],
    [payment, 'order_id', 'other-provider-order'],
    [payment, 'amount', 1200],
    [payment, 'currency', 'USD'],
    [payment, 'status', 'authorized'],
  ]) {
    const original = record[field];
    record[field] = rejected;
    assert.equal(await getVerifiedCheckoutPayment(provider, order, callback), null, field);
    record[field] = original;
  }

  assert.equal(await getVerifiedCheckoutPayment({}, order, {
    ...callback, razorpay_signature: 'invalid',
  }), null);
});
