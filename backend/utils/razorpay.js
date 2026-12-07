import crypto from 'crypto';
import Razorpay from 'razorpay';

// Razorpay signs `${order_id}|${payment_id}` with the key secret (HMAC-SHA256).
export const isValidRazorpaySignature = (orderId, paymentId, signature) => {
  if (
    typeof orderId !== 'string' || !orderId ||
    typeof paymentId !== 'string' || !paymentId ||
    typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)
  ) return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signature, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};


export const createRazorpay = () => new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

export const checkoutAmount = order => Math.round(order.totalPrice * 100);
export const checkoutCurrency = 'INR';

export const getVerifiedCheckoutPayment = async (provider, order, callback) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = callback;
  if (!isValidRazorpaySignature(orderId, paymentId, signature)) return null;

  const [providerOrder, payment] = await Promise.all([
    provider.orders.fetch(orderId),
    provider.payments.fetch(paymentId)
  ]);
  const amount = checkoutAmount(order);
  if (
    providerOrder.id !== orderId || providerOrder.receipt !== order._id.toString() ||
    providerOrder.amount !== amount || providerOrder.currency !== checkoutCurrency ||
    payment.id !== paymentId || payment.order_id !== providerOrder.id ||
    payment.amount !== amount || payment.currency !== checkoutCurrency ||
    payment.status !== 'captured'
  ) return null;

  return payment;
};
