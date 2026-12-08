import { Navigate, Outlet, useLocation } from "react-router";
import { useSelector } from "react-redux";
import Loader from "../components/common/Loader.jsx";

function ProtectedRoute({ allowedRoles }) {
  const location = useLocation();
  const { user, status } = useSelector((state) => state.auth);

  if (status === "checking") {
    return <Loader className="min-h-screen" label="Checking your session..." />;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;