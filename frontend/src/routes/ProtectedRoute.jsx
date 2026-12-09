import { Navigate, Outlet, useLocation } from "react-router";
import { useSelector } from "react-redux";
import Loader from "../components/common/Loader.jsx";
import { ROLES } from "../constants/roles.js";

const dashboardPaths = {
  [ROLES.SUPER_ADMIN]: "/superadmin/dashboard",
  [ROLES.PG_OWNER]: "/owner/dashboard",
  [ROLES.PG_MANAGER]: "/manager/dashboard",
};

function ProtectedRoute({ allowedRoles }) {
  const location = useLocation();
  const { user, status } = useSelector((state) => state.auth);

  if (status === "checking") {
    return <Loader className="min-h-screen" label="Checking your session..." />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  const roleDashboard = dashboardPaths[user.role];
  if (location.pathname === "/" && roleDashboard) {
    return <Navigate to={roleDashboard} replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={roleDashboard || "/"} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;