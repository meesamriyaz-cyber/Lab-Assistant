import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, errorMessage } from '../api.js';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import TestForm from '../components/tests/TestForm.jsx';
import TestTable from '../components/tests/TestTable.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { uiConfig } from '../config/ui.js';

export default function TestsPage() {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedTest, setSelectedTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const canManage = uiConfig.permissions.testManage.includes(user.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const data = await api('/tests?includeInactive=true');
      setItems(data.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save(payload) {
    setBusy(true);
    setError('');
    try {
      await api(selectedTest ? `/tests/${selectedTest._id}` : '/tests', {
        method: selectedTest ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      });
      setShowForm(false);
      setSelectedTest(null);
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading eyebrow="SERVICE DIRECTORY" title="Test catalog" description="Define reportable parameters, specimen requirements and the lab approved intervals for each test." action={canManage && <Button onClick={() => { setSelectedTest(null); setShowForm(true); }}><Plus size={16} /> Add test</Button>} />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">TEST AND PANEL DEFINITIONS</p><h2>Diagnostic tests <span className="count-chip">{items.length}</span></h2></div></div>
        <TestTable items={items} loading={loading} onEdit={canManage ? test => { setSelectedTest(test); setShowForm(true); } : undefined} />
      </section>
      {showForm && <Modal title={selectedTest ? 'Edit test definition' : 'Add a diagnostic test'} eyebrow={selectedTest ? `CATALOG VERSION ${selectedTest.version || 1}` : 'CATALOG ENTRY'} onClose={() => { setShowForm(false); setSelectedTest(null); }} size="large"><TestForm initialValues={selectedTest} onSubmit={save} onCancel={() => { setShowForm(false); setSelectedTest(null); }} busy={busy} /></Modal>}
    </>
  );
}
