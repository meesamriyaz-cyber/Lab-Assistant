import { formatDateTime } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import QualityReviewActions from './QualityReviewActions.jsx';

export default function QualityTable({ items, loading, canReview, userId, busyId, onReview }) {
  const columns = [
    { key: 'test', label: 'Test / parameter', render: item => <><b>{item.test?.code} · {item.test?.name}</b><small className="cell-sub">{item.analyteCode || item.analyteName} · version {item.testVersion}</small></> },
    { key: 'controlName', label: 'Control', render: item => <><b>{item.controlName}</b><small className="cell-sub">Lot {item.lotNumber} · definition v{item.controlDefinitionVersion}</small></> },
    { key: 'observedValue', label: 'Observed', render: item => item.resultType === 'numeric' ? `${item.observedValue} ${item.unit}` : item.observedValue },
    { key: 'expected', label: 'Expected', render: item => item.resultType === 'numeric' ? `${item.expectedLow} – ${item.expectedHigh} ${item.unit}` : item.expectedValue },
    { key: 'status', label: 'Result / review', render: item => <><StatusBadge status={item.status} /><small className="cell-sub"><StatusBadge status={item.reviewStatus} /></small>{item.reviewNote && <small className="cell-sub">{item.reviewNote}</small>}</> },
    { key: 'performedAt', label: 'Performed / valid until', render: item => <><b>{formatDateTime(item.performedAt)}</b><small className="cell-sub">Valid until {formatDateTime(item.validUntil)}</small></> },
    { key: 'recordedBy', label: 'Recorded / reviewed', render: item => <>{item.recordedBy?.name || '—'}<small className="cell-sub">{item.reviewedBy?.name ? `Reviewed by ${item.reviewedBy.name}` : 'Awaiting reviewer'}</small></> },
    { key: 'actions', label: 'Review', render: item => item.reviewStatus === 'pending' && canReview
      ? <QualityReviewActions isOwn={String(item.recordedBy?._id) === String(userId)} busy={busyId === item._id} onReview={(decision, note) => onReview(item, decision === 'approved' ? 'accepted' : 'rejected', note)} />
      : <span className="quiet-text">—</span> }
  ];
  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No quality records yet" emptyDescription="Record control observations for parameters where your lab requires QC." />;
}
