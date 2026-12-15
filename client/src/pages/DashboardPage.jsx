import { useEffect, useState } from 'react';
import { Activity, ArrowRight, ClipboardList, FlaskConical, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import LoadingLine from '../components/common/LoadingLine.jsx';
import MetricCard from '../components/common/MetricCard.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import RecentOrdersTable from '../components/dashboard/RecentOrdersTable.jsx';
import DiagnosticScene from '../components/visuals/DiagnosticScene.jsx';
import KashmirLandscape from '../components/visuals/KashmirLandscape.jsx';
import DemoDataNotice from '../components/common/DemoDataNotice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, uiConfig } from '../config/ui.js';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const canCreateOrder = uiConfig.permissions.orderCreate.includes(user.role);
  const canRegisterPatient = uiConfig.permissions.patientCreate.includes(user.role);
  const isDemo = user.isDemo === true;

  useEffect(() => {
    api('/dashboard/summary')
      .then(setSummary)
      .catch(requestError => setError(errorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const firstName = user.name?.split(' ')[0] || 'there';
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <PageHeading
        eyebrow={`${formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()} · CENTRE OPERATIONS`}
        title={`${greeting}, ${firstName}.`}
        description="Here’s the shape of your day at the lab."
        action={<span className="today-chip"><i /> TODAY’S SNAPSHOT</span>}
      />
      {isDemo && <DemoDataNotice />}
      <ErrorBanner>{error}</ErrorBanner>

      <section className="dashboard-hero">
        <KashmirLandscape variant="dashboard" />
        <div className="dashboard-hero-copy">
          <p className="eyebrow">{uiConfig.brand.shortName} · DAILY OPERATIONS</p>
          <h2>Care moves forward<br />one result at a time.</h2>
          <p>Keep requests moving and your team aligned from first registration to final review.</p>
          <div className="hero-actions">
            {canCreateOrder && <Link className="button button-light" to="/orders">Create lab order <ArrowRight size={15} /></Link>}
            {canRegisterPatient && <Link className="button button-ghost-light" to="/patients">Register patient</Link>}
          </div>
        </div>
        <div className="dashboard-hero-orbit"><DiagnosticScene className="dashboard-scene" /><span className="orbit-label orbit-label-a">SAMPLE · 04</span><span className="orbit-label orbit-label-b">LAB · READY</span></div>
        <div className="hero-index">01 <i /> 03</div>
      </section>

      <section className="metric-grid" aria-label="Centre summary">
        <MetricCard label="Orders today" value={summary?.todayOrders} context="Registered since midnight" icon={ClipboardList} accent="gold" />
        <MetricCard label="In the lab" value={summary?.activeOrders} context="Awaiting completion" icon={FlaskConical} accent="blue" />
        <MetricCard label="Registered patients" value={summary?.patients} context={isDemo ? 'Seeded demo records' : 'Centre-wide records'} icon={UsersRound} accent="green" />
        <MetricCard label="Active tests" value={summary?.tests} context={isDemo ? 'Synthetic demo catalog' : 'Available in the catalog'} icon={Activity} accent="violet" />
      </section>

      <section className="panel activity-panel">
        <div className="panel-heading">
          <div><p className="eyebrow">WORKFLOW · RECENT ACTIVITY</p><h2>Lab orders</h2></div>
          <Link className="text-link" to="/orders">View order register <ArrowRight size={15} /></Link>
        </div>
        {loading ? <LoadingLine label="Loading today’s activity" /> : <RecentOrdersTable items={summary?.recentOrders || []} />}
      </section>
    </>
  );
}
