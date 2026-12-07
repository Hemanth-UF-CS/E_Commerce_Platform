import Order from '../models/orderModel.js';
import Product from '../models/productModel.js';
import { calcPrices } from '../utils/pricing.js';
import { createRazorpay, getVerifiedCheckoutPayment } from '../utils/razorpay.js';

// @desc     Create new order
// @method   POST
// @endpoint /api/v1/orders
// @access   Private
const addOrderItems = async (req, res, next) => {
  try {
    const { cartItems, shippingAddress, paymentMethod } = req.body;

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      res.statusCode = 400;
      throw new Error('No order items.');
    }

    const ids = cartItems.map(item => item._id);
    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map(p => [p._id.toString(), p]));

    const orderItems = cartItems.map(item => {
      const product = byId.get(String(item._id));
      const qty = Number(item.qty);
      if (!product) {
        res.statusCode = 400;
        throw new Error(`Product not found: ${item._id}`);
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > product.countInStock) {
        res.statusCode = 400;
        throw new Error(`Invalid quantity for ${product.name}`);
      }
      return {
        name: product.name,
        image: product.image,
        price: product.price,
        qty,
        product: product._id
      };
    });

    const order = new Order({
      user: req.user._id,
      orderItems,
      shippingAddress,
      paymentMethod,
      ...calcPrices(orderItems)
    });

    const createdOrder = await order.save();

    res.status(201).json(createdOrder);
  } catch (error) {
    next(error);
  }
};

// @desc     Get logged-in user orders
// @method   GET
// @endpoint /api/v1/orders/my-orders
// @access   Private
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id });

    if (!orders || orders.length === 0) {
      res.statusCode = 404;
      throw new Error('No orders found for the logged-in user.');
    }

    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
};

// @desc     Get order by ID
// @method   GET
// @endpoint /api/v1/orders/:id
// @access   Private
const getOrderById = async (req, res, next) => {
  try {
    const { id: orderId } = req.params;

    const order = await Order.findById(orderId).populate('user', 'name email');

    // 404 rather than 403 so order ids cannot be probed.
    if (!order || (!req.user.isAdmin && !order.user._id.equals(req.user._id))) {
      res.statusCode = 404;
      throw new Error('Order not found!');
    }

    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
};

// @desc     Update order to paid
// @method   PUT
// @endpoint /api/v1/orders/:id/pay
// @access   Private
const updateOrderToPaid = async (req, res, next) => {
  try {
    const { id: orderId } = req.params;
    const order = await Order.findById(orderId);

    if (!order || !order.user.equals(req.user._id)) {
      res.statusCode = 404;
      throw new Error('Order not found!');
    }
    if (order.isPaid) {
      res.statusCode = 409;
      throw new Error('Order is already paid.');
    }
    let payment;
    try {
      payment = await getVerifiedCheckoutPayment(createRazorpay(), order, req.body);
    } catch (error) {
      res.statusCode = 502;
      throw new Error('Payment provider is unavailable.', { cause: error });
    }
    if (!payment) {
      res.statusCode = 400;
      throw new Error('Captured payment could not be verified for this order.');
    }

    const paidAt = new Date();
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, user: req.user._id, isPaid: false },
      {
        $set: {
          isPaid: true,
          paidAt,
          paymentResult: {
            id: payment.id,
            status: payment.status,
            update_time: paidAt.toISOString()
          }
        }
      },
      { new: true }
    );
    if (!updatedOrder) {
      res.statusCode = 409;
      throw new Error('Order payment status changed while verifying payment.');
    }

    res.status(200).json(updatedOrder);
  } catch (error) {
    next(error);
  }
};

// @desc     Update order to delivered
// @method   PUT
// @endpoint /api/v1/orders/:id/deliver
// @access   Private/Admin
const updateOrderToDeliver = async (req, res, next) => {
  try {
    const { id: orderId } = req.params;
    const order = await Order.findById(orderId);

    if (!order) {
      res.statusCode = 404;
      throw new Error('Order not found!');
    }

    order.isDelivered = true;
    order.deliveredAt = new Date();

    const updatedDeliver = await order.save();

    res.status(200).json(updatedDeliver);
  } catch (error) {
    next(error);
  }
};

// @desc     Get all orders
// @method   GET
// @endpoint /api/v1/orders
// @access   Private/Admin
const getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().populate('user', 'id name');

    if (!orders || orders.length === 0) {
      res.statusCode = 404;
      throw new Error('Orders not found!');
    }
    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
};

export {
  addOrderItems,
  getMyOrders,
  getOrderById,
  updateOrderToPaid,
  updateOrderToDeliver,
  getOrders
};
