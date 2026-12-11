import { useEffect } from 'react';
import { toast } from 'react-toastify';
import AppRoutes from '../routes/AppRoutes.jsx';

function App() {
  useEffect(() => {
    const showToast = (event) => toast.info(event.detail);
    window.addEventListener('pgpilot:toast', showToast);
    return () => window.removeEventListener('pgpilot:toast', showToast);
  }, []);

  return <AppRoutes />;
}

export default App;
