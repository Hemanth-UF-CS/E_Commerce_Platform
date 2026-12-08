import { useEffect, useState } from 'react';
import { Button, ListGroup } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import CheckoutSteps from '../components/CheckoutSteps';
import Loader from '../components/Loader';
import Message from '../components/Message';
import { clearCartItems, removeFromCart } from '../slices/cartSlice';
import { useCreateOrderMutation, useGetOrderDetailsQuery } from '../slices/ordersApiSlice';
import { addCurrency } from '../utils/addCurrency';

export function CartPage() {
  const { cartItems, totalPrice } = useSelector(state => state.cart);
  const dispatch = useDispatch();

  return (
    <>
      <h1>Cart</h1>
      {cartItems.length === 0 ? (
        <p>Your cart is empty. <Link to='/'>Browse products</Link></p>
      ) : (
        <>
          <ListGroup className='mb-3'>
            {cartItems.map(item => (
              <ListGroup.Item key={item._id} className='d-flex align-items-center justify-content-between'>
                <span>
                  <Link to={`/product/${item._id}`}>{item.name}</Link> × {item.qty}
                </span>
                <Button variant='outline-secondary' aria-label={`Remove ${item.name}`} onClick={() => dispatch(removeFromCart(item._id))}>
                  Remove
                </Button>
              </ListGroup.Item>
            ))}
          </ListGroup>
          <p>Estimated total {addCurrency(totalPrice)}</p>
          <Link to='/shipping' className='btn btn-primary'>Continue to shipping</Link>
        </>
      )}
    </>
  );
}

export function PlaceOrderPage() {
  const { cartItems, shippingAddress, paymentMethod, itemsPrice, shippingPrice, taxPrice, totalPrice } =
    useSelector(state => state.cart);
  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (!cartItems.length) return <Navigate to='/cart' replace />;
  const { address, city, postalCode, country } = shippingAddress || {};
  if (![address, city, postalCode, country].every(value => typeof value === 'string' && value.trim())) {
    return <Navigate to='/shipping' replace />;
  }

  async function submit() {
    setError('');
    try {
      const order = await createOrder({
        cartItems, shippingAddress, paymentMethod, itemsPrice, shippingPrice, taxPrice, totalPrice
      }).unwrap();
      navigate(`/order/${order._id}`, { replace: true, state: { completedCheckout: true } });
    } catch (failure) {
      setError(failure?.data?.message || 'Unable to create your order.');
    }
  }

  return (
    <>
      <CheckoutSteps step1 step2 step3 step4 />
      <h1>Review order</h1>
      <p>{[address, city, postalCode, country].join(', ')}</p>
      <p>Estimated total {addCurrency(totalPrice)}</p>
      <p>Submitting creates an unpaid order.</p>
      {error && <Message variant='danger'>{error}</Message>}
      <Button onClick={submit} disabled={isLoading}>Create order</Button>
    </>
  );
}

export function OrderDetailsPage() {
  const { id } = useParams();
  const { pathname, state } = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data: order, isLoading, error } = useGetOrderDetailsQuery(id);

  useEffect(() => {
    if (!state?.completedCheckout) return;
    dispatch(clearCartItems());
    navigate(pathname, { replace: true, state: null });
  }, [dispatch, navigate, pathname, state]);

  if (isLoading) return <Loader />;
  if (error || !order) {
    return <Message variant='danger'>{error?.data?.message || 'Order unavailable.'}</Message>;
  }

  return (
    <>
      <h1>Order {order._id}</h1>
      <p>Payment status: {order.isPaid ? 'Paid' : 'Unpaid'}</p>
      <p>Delivery status: {order.isDelivered ? 'Delivered' : 'Pending'}</p>
      <ListGroup className='mb-3'>
        {order.orderItems.map(({ _id, name, qty }) => (
          <ListGroup.Item key={_id}>{name} × {qty}</ListGroup.Item>
        ))}
      </ListGroup>
      <p>Total {addCurrency(order.totalPrice)}</p>
    </>
  );
}
