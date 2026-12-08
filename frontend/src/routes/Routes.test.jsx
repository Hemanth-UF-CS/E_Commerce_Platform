import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import store from '../store';
import { logout, setCredentials } from '../slices/authSlice';
import { addToCart, clearCartItems, saveShippingAddress } from '../slices/cartSlice';
import { ShopRoutes } from './Routes';

const mockCreateOrder = jest.fn();

jest.mock('../slices/ordersApiSlice', () => ({
  ...jest.requireActual('../slices/ordersApiSlice'),
  useCreateOrderMutation: () => [mockCreateOrder, { isLoading: false }],
  useGetOrderDetailsQuery: () => ({
    data: { _id: 'order-1', isPaid: false, isDelivered: false, orderItems: [], totalPrice: 21.5 }
  }),
}));

function renderPath(path) {
  return render(
    <HelmetProvider>
      <Provider store={store}>
        <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ShopRoutes />
        </MemoryRouter>
      </Provider>
    </HelmetProvider>
  );
}

beforeEach(() => {
  store.dispatch(logout());
  store.dispatch(clearCartItems());
  store.dispatch(saveShippingAddress({}));
  mockCreateOrder.mockReset();
});

test('cart is reachable and guests must sign in to check out', async () => {
  const cart = renderPath('/cart');
  expect(screen.getByRole('heading', { name: 'Cart' })).toBeInTheDocument();
  expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
  cart.unmount();

  renderPath('/shipping');
  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
});

test('customer accounts cannot open the admin order list', async () => {
  store.dispatch(setCredentials({ name: 'Customer', isAdmin: false }));

  renderPath('/admin/order-list');

  expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument();
});

test('order review submits to the API and clears the cart only after success', async () => {
  store.dispatch(setCredentials({ name: 'Customer', isAdmin: false }));
  store.dispatch(addToCart({ _id: 'product-1', name: 'Sample', qty: 1, price: 10 }));
  store.dispatch(saveShippingAddress({ address: 'Example Street', city: 'Test City', postalCode: '00000', country: 'Test' }));
  mockCreateOrder.mockReturnValueOnce({ unwrap: () => Promise.reject({ data: { message: 'Try again' } }) });
  mockCreateOrder.mockReturnValueOnce({ unwrap: () => Promise.resolve({ _id: 'order-1' }) });

  renderPath('/place-order');
  fireEvent.click(screen.getByRole('button', { name: 'Create order' }));

  expect(await screen.findByText('Try again')).toBeInTheDocument();
  expect(store.getState().cart.cartItems).toHaveLength(1);

  fireEvent.click(screen.getByRole('button', { name: 'Create order' }));

  expect(await screen.findByRole('heading', { name: 'Order order-1' })).toBeInTheDocument();
  expect(screen.getByText('Payment status: Unpaid')).toBeInTheDocument();
  expect(mockCreateOrder).toHaveBeenLastCalledWith(expect.objectContaining({
    cartItems: [expect.objectContaining({ _id: 'product-1', qty: 1 })],
    paymentMethod: 'Razorpay',
  }));
  await waitFor(() => expect(store.getState().cart.cartItems).toHaveLength(0));
});
