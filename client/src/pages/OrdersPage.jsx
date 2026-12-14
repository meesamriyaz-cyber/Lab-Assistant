import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, errorMessage } from '../api.js';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import OrderForm from '../components/orders/OrderForm.jsx';
import OrderTable from '../components/orders/OrderTable.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { uiConfig } from '../config/ui.js';

export default function OrdersPage() {
  const [items, setItems] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tests, setTests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const canCreate = uiConfig.permissions.orderCreate.includes(user.role);
  const canUpdate = uiConfig.permissions.orderStatus.includes(user.role);
  const canEnterResults = uiConfig.permissions.resultEnter.includes(user.role);
  const canReadReports = uiConfig.permissions.reportRead.includes(user.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const [ordersData, patientsData, testsData] = await Promise.all([
        api('/orders'), api('/patients?limit=100'), api('/tests')
      ]);
      setItems(ordersData.items);
      setPatients(patientsData.items);
      setTests(testsData.items);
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
    const form = new FormData(event.currentTarget);
    const payload = {
      patientId: form.get('patientId'),
      testIds: form.getAll('testIds'),
      notes: form.get('notes')
    };
    try {
      await api('/orders', { method: 'POST', body: JSON.stringify(payload) });
      setShowForm(false);
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(id, status) {
    try {
      await api(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  async function changeSpecimenStatus(orderId, itemId, status, note = '') {
    try {
      await api(`/orders/${orderId}/items/${itemId}/specimen`, {
        method: 'PATCH', body: JSON.stringify({ status, note })
      });
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  return (
    <>
      <PageHeading eyebrow="LAB WORKFLOW" title="Lab orders" description="Create test requests and follow their progress through the lab." action={canCreate && <Button onClick={() => setShowForm(true)}><Plus size={16} /> New order</Button>} />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">ORDER REGISTER</p><h2>All lab orders <span className="count-chip">{items.length}</span></h2></div></div>
        <OrderTable items={items} loading={loading} onStatus={canUpdate ? changeStatus : undefined} onSpecimenStatus={canUpdate ? changeSpecimenStatus : undefined} canEnterResults={canEnterResults} canReadReports={canReadReports} />
      </section>
      {showForm && canCreate && <Modal title="Create a lab order" eyebrow="NEW REQUEST" onClose={() => setShowForm(false)} size="large"><OrderForm patients={patients} tests={tests} onSubmit={create} onCancel={() => setShowForm(false)} busy={busy} /></Modal>}
    </>
  );
}
