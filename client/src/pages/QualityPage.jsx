import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, errorMessage } from '../api.js';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import QualityForm from '../components/quality/QualityForm.jsx';
import QualityTable from '../components/quality/QualityTable.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { uiConfig } from '../config/ui.js';

export default function QualityPage() {
  const { user } = useAuth();
  const canManage = uiConfig.permissions.qualityManage.includes(user.role);
  const [tests, setTests] = useState([]);
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const [qualityData, testData] = await Promise.all([api('/quality/records'), api('/tests')]);
      setItems(qualityData.items);
      setTests(testData.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function create(payload) {
    setBusy(true);
    setError('');
    try {
      await api('/quality/records', { method: 'POST', body: JSON.stringify(payload) });
      setShowForm(false);
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading eyebrow="LAB WORKFLOW · QUALITY" title="Quality control" description="Record control observations against the limits approved for each test parameter." action={canManage && <Button onClick={() => setShowForm(true)}><Plus size={15} /> Record QC</Button>} />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">CONTROL HISTORY</p><h2>Recent QC records <span className="count-chip">{items.length}</span></h2></div></div>
        <QualityTable items={items} loading={loading} />
      </section>
      {showForm && <Modal title="Record a quality control" eyebrow="CONTROL OBSERVATION" onClose={() => setShowForm(false)} size="large"><QualityForm tests={tests} onSubmit={create} onCancel={() => setShowForm(false)} busy={busy} /></Modal>}
    </>
  );
}
