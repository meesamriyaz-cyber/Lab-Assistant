import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { api, errorMessage } from '../api.js';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import PatientForm from '../components/patients/PatientForm.jsx';
import PatientTable from '../components/patients/PatientTable.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { uiConfig } from '../config/ui.js';

export default function PatientsPage() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const canRegister = uiConfig.permissions.patientCreate.includes(user.role);

  const load = useCallback(async (term = '') => {
    setLoading(true);
    try {
      setError('');
      const data = await api(`/patients?q=${encodeURIComponent(term)}`);
      setItems(data.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(''); }, [load]);

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const formElement = event.currentTarget;
    const payload = Object.fromEntries(new FormData(formElement).entries());
    try {
      await api('/patients', { method: 'POST', body: JSON.stringify(payload) });
      formElement.reset();
      setShowForm(false);
      setQuery('');
      await load('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    load(query);
  }

  return (
    <>
      <PageHeading eyebrow="PATIENT RECORDS" title="Patients" description="Register and find people receiving care at your centre." action={canRegister && <Button onClick={() => setShowForm(true)}><Plus size={16} /> Register patient</Button>} />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel directory-panel">
        <div className="panel-heading panel-heading-table">
          <div><p className="eyebrow">CENTRE DIRECTORY</p><h2>Patient records <span className="count-chip">{items.length}</span></h2></div>
          <form className="search-box" onSubmit={submitSearch}>
            <Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name, code or phone" aria-label="Search patients" />
            <Button type="submit" variant="quiet">Search</Button>
          </form>
        </div>
        <PatientTable items={items} loading={loading} />
      </section>
      {showForm && <Modal title="Register a patient" eyebrow="NEW RECORD" onClose={() => setShowForm(false)}><PatientForm onSubmit={create} onCancel={() => setShowForm(false)} busy={busy} /></Modal>}
    </>
  );
}
