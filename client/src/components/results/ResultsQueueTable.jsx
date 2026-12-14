import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

export default function ResultsQueueTable({ items, loading }) {
  const columns = [
    { key: 'orderNumber', label: 'Accession', render: order => <><b className="mono">{order.orderNumber}</b><small className="cell-sub">{formatDateTime(order.createdAt)}</small></> },
    { key: 'patient', label: 'Patient', render: order => <><b>{order.patientSnapshot?.firstName} {order.patientSnapshot?.lastName}</b><small className="cell-sub">{order.patientSnapshot?.patientCode}</small></> },
    { key: 'tests', label: 'Tests', render: order => order.items?.map(item => item.code).join(', ') || '—' },
    { key: 'specimens', label: 'Specimens', render: order => `${order.items?.filter(item => item.specimenStatus === 'received').length || 0} / ${order.items?.length || 0} received` },
    { key: 'status', label: 'Workflow', render: order => <StatusBadge status={order.status} /> },
    { key: 'action', label: '', render: order => <Link className="button button-outline table-action-button" to={`/results/${order._id}`}>Open workbench <ArrowRight size={13} /></Link> }
  ];
  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No results waiting" emptyDescription="Orders move here after samples are received and processing begins." />;
}
