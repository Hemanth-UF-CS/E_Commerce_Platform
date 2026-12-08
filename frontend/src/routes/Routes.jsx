import { Container } from 'react-bootstrap';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import AdminDashboard from '../AdminDashboard';
import AdminRoute from '../components/AdminRoute';
import Footer from '../components/Footer';
import Header from '../components/Header';
import PrivateRoute from '../components/PrivateRoute';
import ProfileForm from '../components/ProfileForm';
import HomePage from '../pages/HomePage';
import ProductPage from '../pages/ProductPage';
import LoginPage from '../pages/LoginPage';
import ShippingPage from '../pages/ShippingPage';
import PaymentPage from '../pages/PaymentPage';
import { CartPage, OrderDetailsPage, PlaceOrderPage } from '../pages/CheckoutPages';
import AdminLoginPage from '../pages/admin/AdminLoginPage';
import AdminProfilePage from '../pages/admin/AdminProfilePage';
import OrderListPage from '../pages/admin/OrderListPage';
import ProductFormPage from '../pages/admin/ProductFormPage';
import UpdateUserFormPage from '../pages/admin/UpdateUserFormPage';

function StoreLayout() {
  return (
    <>
      <Header />
      <main className='py-3'>
        <Container><Outlet /></Container>
      </main>
      <Footer />
      <ToastContainer autoClose={3000} />
    </>
  );
}

function NotFound() {
  return (
    <>
      <h1>Page unavailable</h1>
      <Link to='/'>Browse products</Link>
    </>
  );
}

export function ShopRoutes() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<HomePage />} />
        <Route path='product/:id' element={<ProductPage />} />
        <Route path='cart' element={<CartPage />} />
        <Route path='login' element={<LoginPage />} />
        <Route element={<PrivateRoute />}>
          <Route path='profile' element={<><h1>Profile</h1><ProfileForm /></>} />
          <Route path='shipping' element={<ShippingPage />} />
          <Route path='payment' element={<PaymentPage />} />
          <Route path='place-order' element={<PlaceOrderPage />} />
          <Route path='order/:id' element={<OrderDetailsPage />} />
        </Route>
        <Route path='*' element={<NotFound />} />
      </Route>
      <Route path='admin/login' element={<AdminLoginPage />} />
      <Route element={<AdminRoute />}>
        <Route path='admin' element={<AdminDashboard />}>
          <Route index element={<Navigate to='order-list' replace />} />
          <Route path='dashboard' element={<Navigate to='../order-list' replace />} />
          <Route path='order-list' element={<OrderListPage />} />
          <Route path='order/:id' element={<OrderDetailsPage />} />
          <Route path='product/create' element={<ProductFormPage />} />
          <Route path='product/:id/edit' element={<ProductFormPage />} />
          <Route path='user/:id/edit' element={<UpdateUserFormPage />} />
          <Route path='profile' element={<AdminProfilePage />} />
          <Route path='*' element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default function StoreRouter() {
  return <BrowserRouter><ShopRoutes /></BrowserRouter>;
}
