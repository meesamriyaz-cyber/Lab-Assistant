import { formatDateTime } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import QualityReviewActions from './QualityReviewActions.jsx';
import QualityRetireAction from './QualityRetireAction.jsx';

export default function QualityControlTable({ items, loading, canReview, userId, busyId, onReview, onRetire }) {
  const columns = [
    { key: 'test', label: 'Test / parameter', render: item => <><b>{item.test?.code} · {item.test?.name}</b><small className="cell-sub">{item.analyteCode || item.analyteName} · v{item.testVersion}</small></> },
    { key: 'controlName', label: 'Control material', render: item => <><b>{item.controlName}</b><small className="cell-sub">Lot {item.lotNumber} · version {item.version}</small></> },
    { key: 'limits', label: 'Approved limits', render: item => item.resultType === 'numeric' ? `${item.expectedLow} – ${item.expectedHigh} ${item.unit}` : item.expectedValue },
    { key: 'instrument', label: 'Instrument / validity', render: item => <>{item.instrument || 'Any instrument'}<small className="cell-sub">{item.validityHours} hours</small></> },
    { key: 'status', label: 'State', render: item => <><StatusBadge status={item.status} />{item.reviewNote && <small className="cell-sub">{item.reviewNote}</small>}{item.retirementReason && <small className="cell-sub">{item.retirementReason}</small>}</> },
    { key: 'createdBy', label: 'Created / reviewed', render: item => <>{item.createdBy?.name || '—'}<small className="cell-sub">{item.approvedBy?.name ? `Approved by ${item.approvedBy.name}` : `Submitted ${formatDateTime(item.createdAt)}`}</small></> },
    { key: 'actions', label: 'Review', render: item => item.status === 'pending_review' && canReview
      ? <QualityReviewActions isOwn={String(item.createdBy?._id) === String(userId)} busy={busyId === item._id} onReview={(decision, note) => onReview(item, decision, note)} />
      : item.status === 'approved' && canReview
        ? <QualityRetireAction busy={busyId === item._id} onRetire={reason => onRetire(item, reason)} />
        : <span className="quiet-text">—</span> }
  ];
  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No control definitions yet" emptyDescription="Add a lab-approved material and limit set, then ask another authorized reviewer to approve it." />;
}
