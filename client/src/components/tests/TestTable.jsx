import { formatCurrency } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';

export default function TestTable({ items, loading }) {
  const columns = [
    { key: 'name', label: 'Diagnostic test', render: test => <><b>{test.name}</b><small className="cell-sub">{test.code}</small></> },
    { key: 'department', label: 'Department' },
    { key: 'sampleType', label: 'Specimen' },
    { key: 'turnaroundHours', label: 'Turnaround', render: test => `${test.turnaroundHours} hr` },
    { key: 'price', label: 'Price', render: test => <b>{formatCurrency(test.price)}</b> }
  ];

  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="Catalog is empty" emptyDescription="Add your centre’s diagnostic services to get started." />;
}
