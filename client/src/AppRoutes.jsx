import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import { uiConfig } from './config/ui.js';
import { useAuth } from './context/AuthContext.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import PatientsPage from './pages/PatientsPage.jsx';
import TeamPage from './pages/TeamPage.jsx';
import TestsPage from './pages/TestsPage.jsx';

export default function AppRoutes() {
  const { user } = useAuth();
  const canManageTeam = uiConfig.permissions.teamManage.includes(user?.role);

  useEffect(() => {
    document.title = `${uiConfig.brand.name} | Core ERP`;
  }, []);

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={user ? <AppShell /> : <Navigate to="/login" replace />}>
        <Route index element={<DashboardPage />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="tests" element={<TestsPage />} />
        <Route path="team" element={canManageTeam ? <TeamPage /> : <Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
