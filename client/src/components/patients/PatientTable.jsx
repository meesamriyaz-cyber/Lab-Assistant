import { formatDate } from '../../config/ui.js';
import DataTable from '../common/DataTable.jsx';

export default function PatientTable({ items, loading }) {
  const columns = [
    {
      key: 'patient',
      label: 'Patient',
      render: patient => (
        <div className="person-cell">
          <span className="person-avatar">{patient.firstName?.slice(0, 1)}{patient.lastName?.slice(0, 1)}</span>
          <span><b>{patient.firstName} {patient.lastName}</b><small>{patient.patientCode}</small></span>
        </div>
      )
    },
    { key: 'contact', label: 'Contact', render: patient => patient.phone || patient.email || '—' },
    { key: 'dateOfBirth', label: 'Date of birth', render: patient => formatDate(patient.dateOfBirth) },
    { key: 'createdAt', label: 'Registered', render: patient => formatDate(patient.createdAt) }
  ];

  return (
    <DataTable
      columns={columns}
      rows={items}
      loading={loading}
      emptyTitle="No patients found"
      emptyDescription="Register your first patient or adjust the search."
    />
  );
}
