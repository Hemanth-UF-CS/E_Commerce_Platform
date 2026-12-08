import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function PrivateRoute() {
  const userInfo = useSelector(state => state.auth.userInfo);
  const location = useLocation();

  return userInfo
    ? <Outlet />
    : <Navigate to='/login' state={{ returnTo: location.pathname }} replace />;
}
