import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchManagerDashboard } from "../managerThunks.js";

function useManagerDashboard() {
  const dispatch = useDispatch();
  const dashboard = useSelector((state) => state.manager);
  const refresh = useCallback(() => dispatch(fetchManagerDashboard()), [dispatch]);

  useEffect(() => {
    if (dashboard.status === "idle") refresh();
  }, [dashboard.status, refresh]);

  return { ...dashboard, refresh };
}

export default useManagerDashboard;
