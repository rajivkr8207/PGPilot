import { lazy, Suspense, useEffect } from "react";
import { Route, Routes } from "react-router";
import { useDispatch } from "react-redux";
import LoginPage from "../features/auth/pages/LoginPage.jsx";
import Loader from "../components/common/Loader.jsx";
import NotFoundPage from "../components/common/NotFoundPage.jsx";
import { restoreSession } from "../features/auth/authThunk.js";
import ProtectedRoute from "./ProtectedRoute.jsx";
import { ROLES } from "../constants/roles.js";

const Dashboard = lazy(() => import("../features/dashboard/Dashboard.jsx"));
const SuperAdminDashboardPage = lazy(
  () => import("../features/superadmin/pages/SuperAdminDashboardPage.jsx"),
);
const OwnerDashboardPage = lazy(() => import("../features/owner/pages/OwnerDashboardPage.jsx"));
const ManagerDashboardPage = lazy(() => import("../features/manager/pages/ManagerDashboardPage.jsx"));
const ManagementPage = lazy(() => import("../features/management/pages/ManagementPage.jsx"));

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
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} />}>
        <Route path="/superadmin/dashboard" element={<SuperAdminDashboardPage />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={[ROLES.PG_OWNER]} />}>
        <Route
          path="/owner/dashboard"
          element={lazyPage(OwnerDashboardPage, "Loading your dashboard...")}
        />
        <Route
          path="/owner/manage/:resource"
          element={lazyPage(ManagementPage, "Loading management tools...")}
        />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={[ROLES.PG_MANAGER]} />}>
        <Route
          path="/manager/dashboard"
          element={lazyPage(ManagerDashboardPage, "Loading your operations...")}
        />
        <Route
          path="/manager/manage/:resource"
          element={lazyPage(ManagementPage, "Loading management tools...")}
        />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRoutes;