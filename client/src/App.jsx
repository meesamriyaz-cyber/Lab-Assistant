import { AuthProvider } from './context/AuthContext.jsx';
import AppRoutes from './AppRoutes.jsx';

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}
