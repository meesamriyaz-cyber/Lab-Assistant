import { useCallback, useEffect, useState } from 'react';
import { Plus, ClipboardCheck } from 'lucide-react';
import { api, errorMessage } from '../api.js';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import QualityControlForm from '../components/quality/QualityControlForm.jsx';
import QualityControlTable from '../components/quality/QualityControlTable.jsx';
import QualityForm from '../components/quality/QualityForm.jsx';
import QualityTable from '../components/quality/QualityTable.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { uiConfig } from '../config/ui.js';

export default function QualityPage() {
  const { user } = useAuth();
  const canManage = uiConfig.permissions.qualityManage.includes(user.role);
  const canReview = uiConfig.permissions.qualityReview.includes(user.role);
  const [tests, setTests] = useState([]);
  const [controls, setControls] = useState([]);
  const [items, setItems] = useState([]);
  const [showControlForm, setShowControlForm] = useState(false);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const [qualityData, controlData, testData] = await Promise.all([
        api('/quality/records'), api('/quality/controls'), api('/tests')
      ]);
      setItems(qualityData.items);
      setControls(controlData.items);
      setTests(testData.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createControl(payload) {
    setBusy(true);
    setError('');
    try {
      await api('/quality/controls', { method: 'POST', body: JSON.stringify(payload) });
      setShowControlForm(false);
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function createRecord(payload) {
    setBusy(true);
    setError('');
    try {
      await api('/quality/records', { method: 'POST', body: JSON.stringify(payload) });
      setShowRecordForm(false);
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function reviewControl(item, decision, note) {
    setBusyId(item._id);
    setError('');
    try {
      await api(`/quality/controls/${item._id}/review`, {
        method: 'PATCH', body: JSON.stringify({ decision, note })
      });
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  async function reviewRecord(item, decision, note) {
    setBusyId(item._id);
    setError('');
    try {
      await api(`/quality/records/${item._id}/review`, {
        method: 'PATCH', body: JSON.stringify({ decision, note })
      });
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  async function retireControl(item, reason) {
    setBusyId(item._id);
    setError('');
    try {
      await api(`/quality/controls/${item._id}/retire`, { method: 'POST', body: JSON.stringify({ reason }) });
      await load();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  const activeControls = controls.filter(control => control.status === 'approved');

  return (
    <>
      <PageHeading
        eyebrow="LAB WORKFLOW · QUALITY"
        title="Quality control"
        description="Approve control limits, record observations, and review QC before it can release reports."
        action={<div className="heading-action">
          {canManage && <Button variant="outline" onClick={() => setShowControlForm(true)}><Plus size={15} /> Add control definition</Button>}
          {canManage && <Button onClick={() => setShowRecordForm(true)} disabled={!activeControls.length}><ClipboardCheck size={15} /> Record QC</Button>}
        </div>}
      />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel quality-panel">
        <div className="panel-heading panel-heading-table">
          <div><p className="eyebrow">LAB APPROVED LIMITS</p><h2>Control definitions <span className="count-chip">{controls.length}</span></h2></div>
          <p className="quality-panel-note">{controls.filter(control => control.status === 'pending_review').length} awaiting review · {activeControls.length} approved</p>
        </div>
        <QualityControlTable items={controls} loading={loading} canReview={canReview} userId={user.id} busyId={busyId} onReview={reviewControl} onRetire={retireControl} />
      </section>
      <section className="panel quality-panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">CONTROL HISTORY</p><h2>Recent observations <span className="count-chip">{items.length}</span></h2></div></div>
        <QualityTable items={items} loading={loading} canReview={canReview} userId={user.id} busyId={busyId} onReview={reviewRecord} />
      </section>
      {showControlForm && <Modal title="Add a QC control definition" eyebrow="CONTROL SETUP · REVIEW REQUIRED" onClose={() => setShowControlForm(false)} size="large"><QualityControlForm tests={tests} onSubmit={createControl} onCancel={() => setShowControlForm(false)} busy={busy} /></Modal>}
      {showRecordForm && <Modal title="Record a QC observation" eyebrow="CONTROL OBSERVATION" onClose={() => setShowRecordForm(false)} size="large"><QualityForm controls={controls} onSubmit={createRecord} onCancel={() => setShowRecordForm(false)} busy={busy} /></Modal>}
    </>
  );
}
