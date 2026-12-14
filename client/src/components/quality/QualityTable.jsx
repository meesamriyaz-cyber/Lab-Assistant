import { formatDateTime } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

export default function QualityTable({ items, loading }) {
  const columns = [
    { key: 'test', label: 'Test / parameter', render: item => <><b>{item.test?.code} · {item.test?.name}</b><small className="cell-sub">{item.analyteCode || item.analyteName} · version {item.testVersion}</small></> },
    { key: 'controlName', label: 'Control', render: item => <><b>{item.controlName}</b><small className="cell-sub">Lot {item.lotNumber}</small></> },
    { key: 'observedValue', label: 'Observed', render: item => item.resultType === 'numeric' ? `${item.observedValue} ${item.unit}` : item.observedValue },
    { key: 'expected', label: 'Expected', render: item => item.resultType === 'numeric' ? `${item.expectedLow} – ${item.expectedHigh} ${item.unit}` : item.expectedValue },
    { key: 'status', label: 'Status', render: item => <StatusBadge status={item.status} /> },
    { key: 'performedAt', label: 'Performed / valid until', render: item => <><b>{formatDateTime(item.performedAt)}</b><small className="cell-sub">Valid until {formatDateTime(item.validUntil)}</small></> },
    { key: 'recordedBy', label: 'Recorded by', render: item => item.recordedBy?.name || '—' }
  ];
  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No quality records yet" emptyDescription="Record control observations for parameters where your lab requires QC." />;
}
