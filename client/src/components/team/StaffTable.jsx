import { uiConfig, formatDate } from '../../config/ui.js';
import Button from '../common/Button.jsx';
import DataTable from '../common/DataTable.jsx';

export default function StaffTable({ items, currentUser, loading, onToggle }) {
  const columns = [
    { key: 'name', label: 'Staff member', render: member => <div className="person-cell"><span className="person-avatar">{member.name?.slice(0, 1)}</span><b>{member.name}</b></div> },
    { key: 'email', label: 'Work email' },
    { key: 'role', label: 'Role', render: member => <span className="role-badge">{uiConfig.roles[member.role] || member.role}</span> },
    { key: 'isActive', label: 'Access', render: member => <span className={`account-state ${member.isActive ? 'is-active' : ''}`}><i />{member.isActive ? 'Active' : 'Inactive'}</span> },
    { key: 'createdAt', label: 'Added', render: member => formatDate(member.createdAt) },
    {
      key: 'action',
      label: '',
      render: member => <Button variant="quiet" className="table-action-button" disabled={(member._id === currentUser.id && member.isActive) || (member.role === 'owner' && currentUser.role !== 'owner')} onClick={() => onToggle(member)}>{member.isActive ? 'Deactivate' : 'Reactivate'}</Button>
    }
  ];

  return <DataTable columns={columns} rows={items} loading={loading} emptyTitle="No team members yet" emptyDescription="Create an account for each staff member who needs access." />;
}
