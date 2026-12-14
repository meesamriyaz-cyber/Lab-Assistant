import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage } from '../api.js';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import LoadingLine from '../components/common/LoadingLine.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import ReportCorrectionForm from '../components/reports/ReportCorrectionForm.jsx';

export default function ReportCorrectionPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api(`/reports/${orderId}`);
      if (!data.item.isCurrent) throw new Error('Only the latest report version can be corrected.');
      setReport(data.item);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => { load(); }, [load]);

  async function submit(payload) {
    setBusy(true);
    setError('');
    try {
      await api(`/reports/${orderId}/corrections`, { method: 'POST', body: JSON.stringify(payload) });
      navigate(`/reports/${orderId}`, { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingLine label="Loading the released report" />;
  if (!report) return <><ErrorBanner>{error}</ErrorBanner><PageHeading eyebrow="REPORT VERSIONING" title="Report unavailable" /></>;

  return <>
    <PageHeading eyebrow={`REPORT CORRECTION · ${report.orderNumber}`} title="Correct a released report" description="Record the reason, review every parameter, and release a new version for the patient record." />
    <ErrorBanner>{error}</ErrorBanner>
    <ReportCorrectionForm report={report} onSubmit={submit} onCancel={() => navigate(`/reports/${orderId}`)} busy={busy} />
  </>;
}
