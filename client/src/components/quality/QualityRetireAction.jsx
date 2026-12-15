import { useState } from 'react';
import Button from '../common/Button.jsx';

export default function QualityRetireAction({ busy = false, onRetire }) {
  const [reason, setReason] = useState('');
  return (
    <div className="quality-review-actions">
      <input aria-label="Reason for retiring this QC lot" value={reason} onChange={event => setReason(event.target.value)} maxLength="1000" placeholder="Retirement reason" />
      <Button className="table-action-button" variant="outline" busy={busy} disabled={reason.trim().length < 3} onClick={() => onRetire(reason)}>Retire lot</Button>
    </div>
  );
}
