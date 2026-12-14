import { formatCurrency, formatDateTime } from '../../config/ui.js';
import Button from '../common/Button.jsx';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

export default function BillingTable({ items, loading, onOpen }) {
  const columns = [
    { key: 'invoice', label: 'Invoice / order', render: item => <><b className="mono">{item.billing.invoiceNumber}</b><small className="cell-sub">{item.orderNumber} · {formatDateTime(item.billing.issuedAt)}</small></> },
    { key: 'patient', label: 'Patient', render: item => <><b>{item.patientSnapshot?.firstName} {item.patientSnapshot?.lastName}</b><small className="cell-sub">{item.patientSnapshot?.patientCode}</small></> },
    { key: 'total', label: 'Total', render: item => formatCurrency(item.billing.totalAmount) },
    { key: 'received', label: 'Net received', render: item => formatCurrency(item.billing.paidAmount - item.billing.refundedAmount) },
    { key: 'balance', label: 'Balance due', render: item => <b>{formatCurrency(item.billing.balanceDue)}</b> },
    { key: 'status', label: 'Invoice status', render: item => <StatusBadge status={item.billing.status} /> },
    { key: 'action', label: 'Details', render: item => <Button variant="outline" className="table-action-button" onClick={() => onOpen(item._id)}>Open invoice</Button> }
  ];

  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No invoices yet" emptyDescription="New lab orders create an invoice from the order's test and price snapshot." />;
}
