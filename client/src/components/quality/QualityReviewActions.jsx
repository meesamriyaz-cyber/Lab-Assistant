import { useState } from 'react';
import Button from '../common/Button.jsx';

export default function QualityReviewActions({ isOwn = false, busy = false, onReview }) {
  const [note, setNote] = useState('');
  if (isOwn) return <small className="quality-review-hint">Separate reviewer required</small>;

  return (
    <div className="quality-review-actions">
      <input aria-label="Review note, required for rejection" value={note} onChange={event => setNote(event.target.value)} maxLength="1000" placeholder="Note for rejection" />
      <div className="table-actions">
        <Button className="table-action-button" busy={busy} onClick={() => onReview('approved', note)}>Approve</Button>
        <Button className="table-action-button" variant="outline" disabled={busy || note.trim().length < 3} onClick={() => onReview('rejected', note)}>Reject</Button>
      </div>
    </div>
  );
}
