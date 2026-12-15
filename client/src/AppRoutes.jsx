import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import RouteLoader from './components/common/RouteLoader.jsx';
import { uiConfig } from './config/ui.js';
import { useAuth } from './context/AuthContext.jsx';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const OrdersPage = lazy(() => import('./pages/OrdersPage.jsx'));
const PatientsPage = lazy(() => import('./pages/PatientsPage.jsx'));
const TeamPage = lazy(() => import('./pages/TeamPage.jsx'));
const TestsPage = lazy(() => import('./pages/TestsPage.jsx'));
const ResultsPage = lazy(() => import('./pages/ResultsPage.jsx'));
const ResultEntryPage = lazy(() => import('./pages/ResultEntryPage.jsx'));
const ReportPage = lazy(() => import('./pages/ReportPage.jsx'));
const QualityPage = lazy(() => import('./pages/QualityPage.jsx'));
const BillingPage = lazy(() => import('./pages/BillingPage.jsx'));
const ReportCorrectionPage = lazy(() => import('./pages/ReportCorrectionPage.jsx'));
const AuditPage = lazy(() => import('./pages/AuditPage.jsx'));

function Page({ children }) {
  return <Suspense fallback={<RouteLoader />}>{children}</Suspense>;
}

export default function AppRoutes() {
  const { user } = useAuth();
  const canManageTeam = uiConfig.permissions.teamManage.includes(user?.role);
  const canEnterResults = uiConfig.permissions.resultEnter.includes(user?.role);
  const canReadReports = uiConfig.permissions.reportRead.includes(user?.role);
  const canReadQuality = uiConfig.permissions.qualityRead.includes(user?.role);
  const canReadBilling = uiConfig.permissions.billingRead.includes(user?.role);
  const canCorrectReports = uiConfig.permissions.reportCorrect.includes(user?.role);
  const canReadAudit = uiConfig.permissions.auditRead.includes(user?.role);

  useEffect(() => {
    document.title = `${uiConfig.brand.name} | Core ERP`;
  }, []);

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Page><LoginPage /></Page>} />
      <Route path="/" element={user ? <AppShell /> : <Navigate to="/login" replace />}>
        <Route index element={<Page><DashboardPage /></Page>} />
        <Route path="patients" element={<Page><PatientsPage /></Page>} />
        <Route path="orders" element={<Page><OrdersPage /></Page>} />
        <Route path="results" element={canEnterResults ? <Page><ResultsPage /></Page> : <Navigate to="/" replace />} />
        <Route path="results/:orderId" element={canEnterResults ? <Page><ResultEntryPage /></Page> : <Navigate to="/" replace />} />
        <Route path="reports/:orderId" element={canReadReports ? <Page><ReportPage /></Page> : <Navigate to="/" replace />} />
        <Route path="reports/:orderId/correct" element={canCorrectReports ? <Page><ReportCorrectionPage /></Page> : <Navigate to="/" replace />} />
        <Route path="quality" element={canReadQuality ? <Page><QualityPage /></Page> : <Navigate to="/" replace />} />
        <Route path="billing" element={canReadBilling ? <Page><BillingPage /></Page> : <Navigate to="/" replace />} />
        <Route path="audit" element={canReadAudit ? <Page><AuditPage /></Page> : <Navigate to="/" replace />} />
        <Route path="tests" element={<Page><TestsPage /></Page>} />
        <Route path="team" element={canManageTeam ? <Page><TeamPage /></Page> : <Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
