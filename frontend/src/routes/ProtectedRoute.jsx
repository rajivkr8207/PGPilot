import { Navigate, Outlet, useLocation } from 'react-router';
import { useSelector } from 'react-redux';
import Loader from '../components/common/Loader.jsx';
import { ROLES } from '../constants/roles.js';

const dashboardPaths = {
  [ROLES.SUPER_ADMIN]: '/superadmin/dashboard',
  [ROLES.PG_OWNER]: '/owner/dashboard',
  [ROLES.PG_MANAGER]: '/manager/dashboard',
  [ROLES.TENANT]: '/tenant/dashboard',
};

function ProtectedRoute({ allowedRoles }) {
  const location = useLocation();
  const { user, status } = useSelector((state) => state.auth);

  if (status === 'checking' || status === 'idle') {
    return <Loader className="min-h-screen" label="Checking your session..." />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const roleDashboard = dashboardPaths[user.role];
  const isRestricted = user.isActive === false || user.isBlocked === true;

  if (isRestricted) {
    if (location.pathname !== '/account-restricted' && location.pathname !== '/profile') {
      return <Navigate to="/account-restricted" replace />;
    }
    return <Outlet />;
  }

  if (location.pathname === '/account-restricted') {
    return <Navigate to={roleDashboard || '/profile'} replace />;
  }

  if (location.pathname === '/' && roleDashboard) {
    return <Navigate to={roleDashboard} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={roleDashboard || '/profile'} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
