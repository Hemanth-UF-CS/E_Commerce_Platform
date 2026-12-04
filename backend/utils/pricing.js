// Mirrors frontend/src/utils/cartUtils.js. The server is the source of truth:
// client-sent prices are ignored and recomputed from the product catalogue.
const round2 = n => Math.round(n * 100) / 100;

export const calcPrices = orderItems => {
  const itemsPrice = round2(
    orderItems.reduce((sum, item) => sum + item.price * item.qty, 0)
  );
  const shippingPrice = itemsPrice > 100 ? 0 : 10;
  const taxPrice = round2(0.15 * itemsPrice);
  const totalPrice = round2(itemsPrice + shippingPrice + taxPrice);
  return { itemsPrice, shippingPrice, taxPrice, totalPrice };
};
