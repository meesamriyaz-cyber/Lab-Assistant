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
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const canManage = uiConfig.permissions.testManage.includes(user.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const data = await api('/tests');
      setItems(data.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      await api('/tests', { method: 'POST', body: JSON.stringify(payload) });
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
      <PageHeading eyebrow="SERVICE DIRECTORY" title="Test catalog" description="Manage active diagnostic services and sample requirements." action={canManage && <Button onClick={() => setShowForm(true)}><Plus size={16} /> Add test</Button>} />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">AVAILABLE SERVICES</p><h2>Diagnostic tests <span className="count-chip">{items.length}</span></h2></div></div>
        <TestTable items={items} loading={loading} />
      </section>
      {showForm && <Modal title="Add a diagnostic test" eyebrow="CATALOG ENTRY" onClose={() => setShowForm(false)}><TestForm onSubmit={create} onCancel={() => setShowForm(false)} busy={busy} /></Modal>}
    </>
  );
}
