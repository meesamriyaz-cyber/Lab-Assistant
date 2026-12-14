import { Pencil } from 'lucide-react';
import { formatCurrency } from '../../config/ui.js';
import Button from '../common/Button.jsx';
import DataTable from '../common/DataTable.jsx';

export default function TestTable({ items, loading, onEdit }) {
  const columns = [
    { key: 'name', label: 'Diagnostic test', render: test => <><b>{test.name}</b><small className="cell-sub">{test.code}</small></> },
    { key: 'department', label: 'Department' },
    { key: 'sampleType', label: 'Specimen' },
    { key: 'parameters', label: 'Parameters', render: test => test.analytes?.length ? test.analytes.map(analyte => analyte.name).join(', ') : <span className="text-warning">Parameters required</span> },
    { key: 'turnaroundHours', label: 'Turnaround', render: test => `${test.turnaroundHours} hr` },
    { key: 'price', label: 'Price', render: test => <b>{formatCurrency(test.price)}</b> },
    { key: 'active', label: 'Catalog', render: test => test.isActive ? 'Active' : <span className="quiet-text">Inactive</span> },
    ...(onEdit ? [{ key: 'edit', label: '', render: test => <Button variant="quiet" className="table-action-button" onClick={() => onEdit(test)}><Pencil size={13} /> Edit</Button> }] : [])
  ];

  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="Catalog is empty" emptyDescription="Add your centre’s diagnostic services to get started." />;
}
