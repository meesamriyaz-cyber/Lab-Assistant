import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api, errorMessage } from '../api.js';
import AuditTable from '../components/audit/AuditTable.jsx';
import Button from '../components/common/Button.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import PageHeading from '../components/common/PageHeading.jsx';

const limit = 50;

export default function AuditPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ q: '', action: '', entityType: '' });
  const [draft, setDraft] = useState(filters);

  const load = useCallback(async ({ nextPage = 1, append = false, applied = filters } = {}) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      setError('');
      const params = new URLSearchParams({ page: String(nextPage), limit: String(limit) });
      if (applied.q.trim()) params.set('q', applied.q.trim());
      if (applied.action) params.set('action', applied.action);
      if (applied.entityType) params.set('entityType', applied.entityType);
      const data = await api(`/audit?${params}`);
      setItems(current => append ? [...current, ...data.items] : data.items);
      setTotal(data.total);
      setPage(nextPage);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filters]);

  useEffect(() => { load({ nextPage: 1, applied: filters }); }, [load, filters]);

  function submit(event) {
    event.preventDefault();
    setFilters(draft);
  }

  return <>
    <PageHeading eyebrow="CENTRE OPERATIONS · ACCESS CONTROL" title="Audit history" description="Read-only record of key actions across patients, tests, specimens, results, reports, billing, quality, and staff." />
    <ErrorBanner>{error}</ErrorBanner>
    <section className="panel audit-filter-panel">
      <form className="audit-filter-form" onSubmit={submit}>
        <label>Search record or event<input value={draft.q} maxLength="120" onChange={event => setDraft(value => ({ ...value, q: event.target.value }))} placeholder="Order number, test code, event name…" /></label>
        <label>Event type<select value={draft.entityType} onChange={event => setDraft(value => ({ ...value, entityType: event.target.value }))}><option value="">All records</option>{['patient', 'test', 'order', 'specimen', 'result', 'report', 'invoice', 'quality', 'staff'].map(type => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></label>
        <label>Action<select value={draft.action} onChange={event => setDraft(value => ({ ...value, action: event.target.value }))}><option value="">All actions</option>{[
          ['auth.login', 'Staff signed in'], ['patient.created', 'Patient registered'], ['test.created', 'Test created'], ['test.updated', 'Test updated'],
          ['order.created', 'Order created'], ['order.status_changed', 'Order status changed'], ['specimen.status_changed', 'Specimen status changed'],
          ['results.saved', 'Results saved'], ['critical_result.communicated', 'Critical communication'], ['report.released', 'Report released'],
          ['report.corrected', 'Report corrected'], ['payment.recorded', 'Payment recorded'], ['refund.recorded', 'Refund recorded'],
          ['payment.reversed', 'Payment reversed'], ['quality.recorded', 'QC recorded'], ['quality.control_created', 'QC control submitted'],
          ['quality.control_approved', 'QC control approved'], ['quality.control_rejected', 'QC control rejected'],
          ['quality.control_retired', 'QC control retired'], ['quality.reviewed', 'QC observation reviewed'],
          ['staff.created', 'Staff created'], ['staff.status_changed', 'Staff status changed']
        ].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <Button type="submit"><Search size={14} /> Apply filters</Button>
      </form>
    </section>
    <section className="panel">
      <div className="panel-heading panel-heading-table"><div><p className="eyebrow">APPEND-ONLY EVENT REGISTER</p><h2>Recent activity <span className="count-chip">{total}</span></h2></div></div>
      <AuditTable items={items} loading={loading} />
      {!loading && items.length < total && <div className="audit-load-more"><Button variant="outline" busy={loadingMore} onClick={() => load({ nextPage: page + 1, append: true })}>Load older events</Button></div>}
    </section>
  </>;
}
