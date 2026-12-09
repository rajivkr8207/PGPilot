import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchOwnerDashboard } from "../ownerThunks.js";

function useOwnerDashboard() {
  const dispatch = useDispatch();
  const dashboard = useSelector((state) => state.owner);
  const refresh = useCallback(() => dispatch(fetchOwnerDashboard()), [dispatch]);

  useEffect(() => {
    if (dashboard.status === "idle") refresh();
  }, [dashboard.status, refresh]);

  return { ...dashboard, refresh };
}

export default useOwnerDashboard;
