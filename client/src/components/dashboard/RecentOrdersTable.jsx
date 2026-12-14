import { formatCurrency, formatDateTime } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

export default function RecentOrdersTable({ items, loading }) {
  const columns = [
    { key: 'orderNumber', label: 'Order', render: order => <><b className="mono">{order.orderNumber}</b><small className="cell-sub">{formatDateTime(order.createdAt)}</small></> },
    { key: 'patient', label: 'Patient', render: order => <><b>{order.patient?.firstName} {order.patient?.lastName}</b><small className="cell-sub">{order.patient?.patientCode}</small></> },
    { key: 'totalAmount', label: 'Total', render: order => formatCurrency(order.totalAmount) },
    { key: 'status', label: 'Status', render: order => <StatusBadge status={order.status} /> }
  ];

  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No orders to show" emptyDescription="New lab orders will appear in this activity list." />;
}
