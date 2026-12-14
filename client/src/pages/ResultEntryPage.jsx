import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import LoadingLine from '../components/common/LoadingLine.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import ResultForm from '../components/results/ResultForm.jsx';
import { api, errorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { uiConfig } from '../config/ui.js';

export default function ResultEntryPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canFinalize = uiConfig.permissions.resultFinalize.includes(user.role);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const data = await api(`/results/${orderId}`);
      if (data.item.status === 'completed') {
        navigate(`/reports/${orderId}`, { replace: true });
        return;
      }
      setOrder(data.item);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [navigate, orderId]);

  useEffect(() => { load(); }, [load]);

  async function save(items) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await api(`/results/${orderId}`, { method: 'PATCH', body: JSON.stringify({ items }) });
      setOrder(data.item);
      setNotice(data.item.status === 'awaiting_review' ? 'Results saved. This order is ready for authorized review.' : 'Draft results saved.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function recordCriticalCommunication(itemId, analyteId, note) {
    setError('');
    setNotice('');
    try {
      const data = await api(`/results/${orderId}/critical-ack`, {
        method: 'POST',
        body: JSON.stringify({ itemId, analyteId, note })
      });
      setOrder(data.item);
      setNotice('Critical-result communication recorded.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  async function finalize() {
    setBusy(true);
    setError('');
    try {
      await api(`/results/${orderId}/finalize`, { method: 'POST', body: JSON.stringify({}) });
      navigate(`/reports/${orderId}`, { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingLine label="Loading the result workspace" />;
  if (!order) return <><ErrorBanner>{error}</ErrorBanner><PageHeading eyebrow="RESULT WORKFLOW" title="Order unavailable" /></>;

  return (
    <>
      <PageHeading eyebrow={`RESULT WORKFLOW · ${order.orderNumber}`} title={order.patientSnapshot ? `${order.patientSnapshot.firstName} ${order.patientSnapshot.lastName}` : 'Enter results'} description="Enter values for each received specimen. An authorized reviewer releases the report." action={<span className={`workflow-chip workflow-chip-${order.status}`}>{order.status.replaceAll('_', ' ')}</span>} />
      <ErrorBanner>{error}</ErrorBanner>
      {notice && <p className="feedback feedback-success" role="status">{notice}</p>}
      <ResultForm order={order} onSave={save} onCriticalAck={recordCriticalCommunication} canFinalize={canFinalize} onFinalize={finalize} busy={busy} />
    </>
  );
}
