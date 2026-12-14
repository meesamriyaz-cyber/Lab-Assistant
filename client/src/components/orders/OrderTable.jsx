import { formatCurrency, formatDateTime } from '../../config/ui.js';
import { Link } from 'react-router-dom';
import Button from '../common/Button.jsx';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import SpecimenWorkflowList from './SpecimenWorkflowList.jsx';

const transitions = {
  registered: ['collected', 'cancelled'],
  collected: ['processing', 'cancelled'],
  processing: [],
  awaiting_review: [],
  completed: [],
  cancelled: []
};

export default function OrderTable({ items, loading, onStatus, onSpecimenStatus, canEnterResults = false, canReadReports = false }) {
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
    { key: 'specimens', label: 'Specimens', render: order => <SpecimenWorkflowList order={order} onTransition={onSpecimenStatus} /> },
    { key: 'amount', label: 'Amount', render: order => formatCurrency(order.totalAmount) },
    { key: 'status', label: 'Status', render: order => <StatusBadge status={order.status} /> },
    {
      key: 'update',
      label: 'Next step',
      render: order => {
        if (order.status === 'completed') return canReadReports ? <Link className="button button-outline table-action-button" to={`/reports/${order._id}`}>View report</Link> : <span className="quiet-text">—</span>;
        if (['processing', 'awaiting_review'].includes(order.status)) return canEnterResults ? <Link className="button button-outline table-action-button" to={`/results/${order._id}`}>Enter results</Link> : <span className="quiet-text">—</span>;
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
