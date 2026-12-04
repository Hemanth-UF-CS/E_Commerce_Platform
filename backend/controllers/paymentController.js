import Razorpay from 'razorpay';
import Order from '../models/orderModel.js';
import { isValidRazorpaySignature } from '../utils/razorpay.js';

const config = (req, res) =>
  res.send({
    // Only the public key id goes to the browser; the secret stays server-side.
    razorpayKeyId: process.env.RAZORPAY_KEY_ID
  });

const order = async (req, res, next) => {
  try {
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    // Amount comes from the stored order, not from the client.
    const stored = await Order.findById(req.body.orderId);
    if (!stored || !stored.user.equals(req.user._id) || stored.isPaid) {
      res.statusCode = 404;
      throw new Error('Order not found!');
    }

    const order = await razorpay.orders.create({
      amount: Math.round(stored.totalPrice * 100),
      currency: 'INR',
      receipt: stored._id.toString()
    });

    if (!order) {
      res.statusCode = 500;
      throw new Error('No order');
    }
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
};

const validate = (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    req.body;

  if (
    !isValidRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    )
  ) {
    res.statusCode = 400;
    throw new Error('Payment could not be verified.');
  }
  res.status(201).json({
    id: razorpay_payment_id,
    status: 'success',
    message: 'payment is successful',
    updateTime: new Date().toISOString()
  });
};

export { config, order, validate };
