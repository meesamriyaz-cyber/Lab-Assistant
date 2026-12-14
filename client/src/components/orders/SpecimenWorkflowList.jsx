import { useState } from 'react';
import Button from '../common/Button.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

export default function SpecimenWorkflowList({ order, onTransition }) {
  const [rejecting, setRejecting] = useState('');
  const [reason, setReason] = useState('');

  function reject(itemId) {
    if (rejecting !== itemId) {
      setRejecting(itemId);
      setReason('');
      return;
    }
    if (!reason.trim()) return;
    onTransition(order._id, itemId, 'rejected', reason.trim());
    setRejecting('');
    setReason('');
  }

  return (
    <div className="specimen-workflow-list">
      {order.items?.map(item => (
        <div className="specimen-workflow-item" key={item._id}>
          <div className="specimen-workflow-summary"><b>{item.code}</b><StatusBadge status={item.specimenStatus} />{item.specimenNote && <small title={item.specimenNote}>{item.specimenNote}</small>}</div>
          {onTransition && rejecting === item._id && <div className="specimen-rejection-form"><input autoFocus value={reason} onChange={event => setReason(event.target.value)} maxLength="500" placeholder="Reason for rejection" /><Button variant="outline" disabled={!reason.trim()} onClick={() => reject(item._id)}>Confirm</Button><Button variant="quiet" onClick={() => setRejecting('')}>Cancel</Button></div>}
          {onTransition && rejecting !== item._id && <div className="specimen-workflow-actions">
            {item.specimenStatus === 'pending' && <Button variant="outline" onClick={() => onTransition(order._id, item._id, 'collected')}>Collected</Button>}
            {item.specimenStatus === 'collected' && <Button variant="outline" onClick={() => onTransition(order._id, item._id, 'received')}>Received</Button>}
            {['pending', 'collected'].includes(item.specimenStatus) && <Button variant="quiet" onClick={() => { setRejecting(item._id); setReason(''); }}>Reject</Button>}
            {item.specimenStatus === 'rejected' && <Button variant="outline" onClick={() => onTransition(order._id, item._id, 'collected')}>Recollected</Button>}
          </div>}
        </div>
      ))}
    </div>
  );
}
