import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import LoadingLine from '../components/common/LoadingLine.jsx';
import Button from '../components/common/Button.jsx';
import ReportTestResults from '../components/reports/ReportTestResults.jsx';
import ReportHistory from '../components/reports/ReportHistory.jsx';
import { formatDate, formatDateTime, uiConfig } from '../config/ui.js';
import { useAuth } from '../context/AuthContext.jsx';

function patientAge(dateOfBirth, onDate) {
  if (!dateOfBirth) return '';
  const birth = new Date(dateOfBirth);
  const reference = new Date(onDate);
  let age = reference.getFullYear() - birth.getFullYear();
  if (reference.getMonth() < birth.getMonth() || (reference.getMonth() === birth.getMonth() && reference.getDate() < birth.getDate())) age -= 1;
  return `${age} years`;
}

export default function ReportPage() {
  const { orderId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedVersion = searchParams.get('version');
  const { user } = useAuth();
  const canCorrect = uiConfig.permissions.reportCorrect.includes(user.role);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const versionQuery = requestedVersion ? `?version=${encodeURIComponent(requestedVersion)}` : '';
      const data = await api(`/reports/${orderId}${versionQuery}`);
      setOrder(data.item);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [orderId, requestedVersion]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingLine label="Loading the finalized report" />;
  if (!order) return <><ErrorBanner>{error}</ErrorBanner><Link className="text-link" to="/orders"><ArrowLeft size={14} /> Back to orders</Link></>;

  const patient = order.patientSnapshot || order.patient;
  const reportNumber = `${order.orderNumber}-R${String(order.reportVersion).padStart(2, '0')}`;

  return (
    <div className="report-page">
      <div className="report-toolbar screen-only">
        <Link className="text-link" to="/orders"><ArrowLeft size={14} /> Back to orders</Link>
        <div className="report-toolbar-actions">
          {order.reportVersions?.length > 1 && <label className="report-version-select">Report history<select value={order.reportVersion} onChange={event => setSearchParams(event.target.value ? { version: event.target.value } : {})}>
            {order.reportVersions.map(version => <option key={version.version} value={version.version}>V{version.version} · {version.kind === 'correction' ? 'Corrected' : 'Original'} · {formatDate(version.releasedAt)}</option>)}
          </select></label>}
          {!order.isCurrent && <Link className="button button-outline" to={`/reports/${orderId}`}>View latest</Link>}
          {canCorrect && order.isCurrent && <Link className="button button-outline" to={`/reports/${orderId}/correct`}>Correct report</Link>}
          <Button onClick={() => window.print()}><Printer size={15} /> Print or save PDF</Button>
        </div>
      </div>
      <ErrorBanner>{error}</ErrorBanner>
      {order.hashValid === false && <ErrorBanner>The stored report snapshot did not pass its integrity check. Do not distribute this version until it is reviewed.</ErrorBanner>}
      <ReportHistory versions={order.reportVersions} currentVersion={order.latestReportVersion} selectedVersion={order.reportVersion} />
      <article className="lab-report">
        <header className="report-brand-header">
          <div><p className="eyebrow">{uiConfig.brand.descriptor.toUpperCase()}</p><h1>{uiConfig.brand.name}</h1></div>
          <div className="report-release-stamp"><span>{order.reportKind === 'correction' ? 'CORRECTED REPORT' : 'FINAL REPORT'}</span><b>{reportNumber}</b><small>Version {order.reportVersion}{order.latestReportVersion > order.reportVersion ? ` of ${order.latestReportVersion}` : ''}</small></div>
        </header>
        <section className="report-patient-summary">
          <div><span>Patient</span><b>{patient?.firstName} {patient?.lastName}</b></div>
          <div><span>Patient ID</span><b>{patient?.patientCode || '—'}</b></div>
          <div><span>Age / sex</span><b>{patientAge(patient?.dateOfBirth, order.createdAt) || '—'} / {patient?.sex || '—'}</b></div>
          <div><span>Accession</span><b>{order.orderNumber}</b></div>
          <div><span>Registered</span><b>{formatDateTime(order.createdAt)}</b></div>
          <div><span>Report released</span><b>{formatDateTime(order.finalizedAt)}</b></div>
        </section>
        {order.reportKind === 'correction' && <div className="report-correction-note"><b>Corrected version {order.reportVersion} · replaces version {order.basedOnVersion}</b><span>Reason: {order.correctionReason}</span></div>}
        {!order.isCurrent && <div className="report-history-note">Historical report version. Version {order.latestReportVersion} is the current released report.</div>}
        <div className="report-order-note">This report belongs to the patient and accession shown above. Verify identity before interpretation.</div>
        {order.items.map(item => <ReportTestResults key={item._id} item={item} />)}
        <footer className="report-signature">
          <div><b>{order.finalizedBy?.name || 'Authorized reviewer'}</b><span>{uiConfig.roles[order.finalizedBy?.role] || 'Authorized reviewer'}</span></div>
          <p>Electronically finalized by an authorized staff member at {formatDate(order.finalizedAt, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
        </footer>
        <footer className="report-confidentiality">Confidential patient information · Printed {formatDateTime(new Date())}</footer>
      </article>
    </div>
  );
}
