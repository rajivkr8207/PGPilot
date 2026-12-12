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
const AccountRestrictedPage = lazy(
  () => import('../components/common/AccountRestrictedPage.jsx'),
);

// Super Admin
const AdminDashboard = lazy(() => import('../features/superadmin/pages/AdminDashboard.jsx'));
const Ownermanagement = lazy(() => import('../features/superadmin/pages/Ownermanagement.jsx'));
const Managermanagement = lazy(() => import('../features/superadmin/pages/Managermanagement.jsx'));
const Tenantmanagement = lazy(() => import('../features/superadmin/pages/Tenantmanagement.jsx'));

// Owner-only
const OwnerDashboard = lazy(() => import('../features/owner/pages/OwnerDashboard.jsx'));
const MyPgsPage = lazy(() => import('../features/owner/pages/MyPgsPage.jsx'));
const ManagerManagementPage = lazy(() => import('../features/owner/pages/ManagerManagementPage.jsx'));

// Shared Owner + Manager operational pages
const RoomBedBoard = lazy(() => import('../features/rooms/pages/RoomBedBoard.jsx'));
const TenantsPage = lazy(() => import('../features/tenants/pages/TenantsPage.jsx'));
const BillingPage = lazy(() => import('../features/billing/pages/BillingPage.jsx'));
const ComplaintsPage = lazy(() => import('../features/complaints/pages/ComplaintsPage.jsx'));
const FoodMenuPage = lazy(() => import('../features/foodMenu/pages/FoodMenuPage.jsx'));

// Tenant portal
const TenantDashboard = lazy(() => import('../features/tenants/pages/TenantDashboard.jsx'));
const TenantStayPage = lazy(() => import('../features/tenants/pages/TenantStayPage.jsx'));
const TenantBillingPage = lazy(() => import('../features/tenants/pages/TenantBillingPage.jsx'));
const TenantComplaintsPage = lazy(
  () => import('../features/tenants/pages/TenantComplaintsPage.jsx'),
);
const TenantFoodMenuPage = lazy(
  () => import('../features/tenants/pages/TenantFoodMenuPage.jsx'),
);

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
        <Route
          path="/account-restricted"
          element={lazyPage(AccountRestrictedPage, 'Loading account status...')}
        />
      </Route>

      {/* Super Admin Routes */}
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

      {/* PG Owner Routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.PG_OWNER]} />}>
        <Route
          path="/owner/dashboard"
          element={lazyPage(OwnerDashboard, 'Loading Owner dashboard...')}
        />
        <Route path="/owner/pgs" element={lazyPage(MyPgsPage, 'Loading My PGs...')} />
        <Route
          path="/owner/managers"
          element={lazyPage(ManagerManagementPage, 'Loading Managers...')}
        />
        <Route path="/owner/rooms" element={lazyPage(RoomBedBoard, 'Loading Rooms & Beds...')} />
        <Route path="/owner/tenants" element={lazyPage(TenantsPage, 'Loading Tenants...')} />
        <Route path="/owner/billing" element={lazyPage(BillingPage, 'Loading Billing...')} />
        <Route
          path="/owner/complaints"
          element={lazyPage(ComplaintsPage, 'Loading Complaints...')}
        />
        <Route path="/owner/food-menu" element={lazyPage(FoodMenuPage, 'Loading Food Menu...')} />
      </Route>

      {/* PG Manager Routes (shares the same modular operational features) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.PG_MANAGER]} />}>
        <Route
          path="/manager/dashboard"
          element={lazyPage(RoomBedBoard, 'Loading Manager dashboard...')}
        />
        <Route path="/manager/rooms" element={lazyPage(RoomBedBoard, 'Loading Rooms & Beds...')} />
        <Route path="/manager/tenants" element={lazyPage(TenantsPage, 'Loading Tenants...')} />
        <Route path="/manager/billing" element={lazyPage(BillingPage, 'Loading Billing...')} />
        <Route
          path="/manager/complaints"
          element={lazyPage(ComplaintsPage, 'Loading Complaints...')}
        />
        <Route
          path="/manager/food-menu"
          element={lazyPage(FoodMenuPage, 'Loading Food Menu...')}
        />
      </Route>

      {/* Tenant Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.TENANT]} />}>
        <Route
          path="/tenant/dashboard"
          element={lazyPage(TenantDashboard, 'Loading tenant dashboard...')}
        />
        <Route path="/tenant/stay" element={lazyPage(TenantStayPage, 'Loading stay details...')} />
        <Route
          path="/tenant/billing"
          element={lazyPage(TenantBillingPage, 'Loading rent and payments...')}
        />
        <Route
          path="/tenant/complaints"
          element={lazyPage(TenantComplaintsPage, 'Loading requests...')}
        />
        <Route
          path="/tenant/food-menu"
          element={lazyPage(TenantFoodMenuPage, 'Loading food menu...')}
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRoutes;
