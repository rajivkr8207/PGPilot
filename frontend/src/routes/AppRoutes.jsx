import { useEffect } from "react";
import { Route, Routes } from "react-router";
import { useDispatch } from "react-redux";
import Dashboard from "../features/dashboard/Dashboard.jsx";
import LoginPage from "../features/auth/pages/LoginPage.jsx";
import NotFoundPage from "../components/common/NotFoundPage.jsx";
import { restoreSession } from "../features/auth/authThunk.js";
import ProtectedRoute from "./ProtectedRoute.jsx";
import { ROLES } from "../constants/roles.js";
import SuperAdminDashboardPage from "../features/superadmin/pages/SuperAdminDashboardPage.jsx";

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
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRoutes;