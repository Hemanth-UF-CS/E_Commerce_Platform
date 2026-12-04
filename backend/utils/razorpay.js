import crypto from 'crypto';

// Razorpay signs `${order_id}|${payment_id}` with the key secret (HMAC-SHA256).
export const isValidRazorpaySignature = (orderId, paymentId, signature) => {
  if (!orderId || !paymentId || typeof signature !== 'string') return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signature, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
