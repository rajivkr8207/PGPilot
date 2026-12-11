import { lazy, Suspense, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate, Route, Routes } from 'react-router';
import Loader from '../components/common/Loader.jsx';
import NotFoundPage from '../components/common/NotFoundPage.jsx';
import { ROLES } from '../constants/roles.js';
import ProtectedRoute from './ProtectedRoute.jsx';
import { restoreSession } from '../features/auth/authThunk.js';

const Login = lazy(() => import('../features/auth/pages/Login.jsx'));
const Profile = lazy(() => import('../features/auth/pages/Profile.jsx'));
const AdminDashboard = lazy(() => import('../features/superadmin/pages/AdminDashboard.jsx'));
const Ownermanagement = lazy(() => import('../features/superadmin/pages/Ownermanagement.jsx'));
const Managermanagement = lazy(() => import('../features/superadmin/pages/Managermanagement.jsx'));
const Tenantmanagement = lazy(() => import('../features/superadmin/pages/Tenantmanagement.jsx'));

const lazyPage = (Page, label) => (
  <Suspense fallback={<Loader className="min-h-screen" label={label} />}>
    <Page />
  </Suspense>
);

function AppRoutes() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={lazyPage(Login, 'Loading login...')} />

      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={lazyPage(Profile, 'Loading profile...')} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
        <Route
          path="/superadmin/dashboard"
          element={lazyPage(AdminDashboard, 'Loading Super Admin dashboard...')}
        />
        <Route
          path="/superadmin/owners"
          element={lazyPage(Ownermanagement, 'Loading PG owners...')}
        />
        <Route
          path="/superadmin/managers"
          element={lazyPage(Managermanagement, 'Loading PG managers...')}
        />
        <Route
          path="/superadmin/tenants"
          element={lazyPage(Tenantmanagement, 'Loading tenants...')}
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRoutes;
