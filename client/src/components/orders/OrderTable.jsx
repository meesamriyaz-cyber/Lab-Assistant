import { formatCurrency, formatDateTime } from '../../config/ui.js';
import Button from '../common/Button.jsx';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

const transitions = {
  registered: ['collected', 'cancelled'],
  collected: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

export default function OrderTable({ items, loading, onStatus }) {
  const columns = [
    {
      key: 'orderNumber',
      label: 'Order',
      render: order => <><b className="mono">{order.orderNumber}</b><small className="cell-sub">{formatDateTime(order.createdAt)}</small></>
    },
    {
      key: 'patient',
      label: 'Patient',
      render: order => <><b>{order.patient?.firstName} {order.patient?.lastName}</b><small className="cell-sub">{order.patient?.patientCode}</small></>
    },
    { key: 'tests', label: 'Tests', render: order => order.items?.map(item => item.code).join(', ') || '—' },
    { key: 'amount', label: 'Amount', render: order => formatCurrency(order.totalAmount) },
    { key: 'status', label: 'Status', render: order => <StatusBadge status={order.status} /> },
    {
      key: 'update',
      label: 'Next step',
      render: order => {
        const next = transitions[order.status] || [];
        if (!onStatus || !next.length) return <span className="quiet-text">—</span>;
        return (
          <div className="table-actions">
            {next.map(status => (
              <Button key={status} variant={status === 'cancelled' ? 'quiet' : 'outline'} onClick={() => onStatus(order._id, status)}>
                {status === 'cancelled' ? 'Cancel' : `Mark ${status}`}
              </Button>
            ))}
          </div>
        );
      }
    }
  ];

  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No lab orders yet" emptyDescription="New requests will appear here once tests are ordered." />;
}
