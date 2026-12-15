import { formatDateTime } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';

const labels = {
  'auth.login': 'Staff signed in',
  'patient.created': 'Patient registered',
  'test.created': 'Test created',
  'test.updated': 'Test definition updated',
  'order.created': 'Lab order created',
  'order.status_changed': 'Order status changed',
  'specimen.status_changed': 'Specimen status changed',
  'results.saved': 'Results saved',
  'critical_result.communicated': 'Critical result communicated',
  'report.released': 'Report released',
  'report.corrected': 'Report corrected',
  'payment.recorded': 'Payment recorded',
  'refund.recorded': 'Refund recorded',
  'payment.reversed': 'Payment reversed',
  'quality.recorded': 'QC record added',
  'quality.control_created': 'QC control submitted',
  'quality.control_approved': 'QC control approved',
  'quality.control_rejected': 'QC control rejected',
  'quality.control_retired': 'QC control retired',
  'quality.reviewed': 'QC observation reviewed',
  'staff.created': 'Staff account created',
  'staff.status_changed': 'Staff status changed'
};

function metadataText(metadata = {}) {
  return Object.entries(metadata).map(([key, value]) => {
    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, letter => letter.toUpperCase());
    const display = key === 'contentHash' ? `${String(value).slice(0, 16)}…` : String(value);
    return `${label}: ${display}`;
  }).join(' · ') || '—';
}

export default function AuditTable({ items, loading }) {
  const columns = [
    { key: 'occurredAt', label: 'When', render: event => <b>{formatDateTime(event.occurredAt)}</b> },
    { key: 'actor', label: 'Staff member', render: event => <><b>{event.actor?.name || 'Former staff'}</b><small className="cell-sub">{event.actor?.role || ''}</small></> },
    { key: 'action', label: 'Action', render: event => <><b>{labels[event.action] || event.action}</b><small className="cell-sub">{event.entityType}</small></> },
    { key: 'target', label: 'Record', render: event => <><b>{event.targetLabel || event.entityId}</b><small className="cell-sub mono">{event.entityId}</small></> },
    { key: 'details', label: 'Details', render: event => <span className="audit-metadata">{metadataText(event.metadata)}</span> }
  ];
  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No audit events found" emptyDescription="Events are recorded as staff complete actions in the core workflows." />;
}
