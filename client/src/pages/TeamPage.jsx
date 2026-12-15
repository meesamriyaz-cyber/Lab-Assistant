import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, errorMessage } from '../api.js';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import StaffForm from '../components/team/StaffForm.jsx';
import StaffTable from '../components/team/StaffTable.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function TeamPage() {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const data = await api('/staff');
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
      await api('/staff', { method: 'POST', body: JSON.stringify(payload) });
      setShowForm(false);
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(member) {
    try {
      await api(`/staff/${member._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !member.isActive })
      });
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  return (
    <>
      <PageHeading eyebrow={`BRANCH ADMINISTRATION · ${user.branchId?.toUpperCase() || 'MAIN'}`} title="Team access" description="Manage staff accounts for the active branch and assign each person a role." action={<Button onClick={() => setShowForm(true)}><Plus size={16} /> Add team member</Button>} />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">ACTIVE BRANCH STAFF</p><h2>Staff accounts <span className="count-chip">{items.length}</span></h2></div></div>
        <StaffTable items={items} currentUser={user} loading={loading} onToggle={toggleActive} />
      </section>
      {showForm && <Modal title="Add a team member" eyebrow="NEW ACCOUNT" onClose={() => setShowForm(false)}><StaffForm currentUser={user} onSubmit={create} onCancel={() => setShowForm(false)} busy={busy} /></Modal>}
    </>
  );
}
