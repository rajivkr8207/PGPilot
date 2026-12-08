import { useEffect } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import AppRoutes from "../routes/AppRoutes.jsx";

function App() {
  const theme = useSelector((state) => state.theme.mode);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("pgpilot-theme", theme);
    } catch (error) {
      console.error("Unable to persist the selected theme.", error);
    }
  }, [theme]);

  useEffect(() => {
    const showToast = (event) => toast.info(event.detail);
    window.addEventListener("pgpilot:toast", showToast);
    return () => window.removeEventListener("pgpilot:toast", showToast);
  }, []);

  return <AppRoutes />;
}

export default App;
