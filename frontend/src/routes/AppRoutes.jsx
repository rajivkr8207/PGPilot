import { lazy, Suspense, useEffect } from "react";
import { Route, Routes } from "react-router";
import { useDispatch } from "react-redux";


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

    </Routes>
  );
}

export default AppRoutes;