import { useEffect, useState } from 'react';
import Button from '../common/Button.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import ResultAnalyteField from './ResultAnalyteField.jsx';

function copyItems(items) {
  return items.map(item => ({
    ...item,
    analytes: item.analytes.map(analyte => ({ ...analyte, referenceRange: analyte.referenceRange ? { ...analyte.referenceRange } : null }))
  }));
}

export default function ResultForm({ order, onSave, onCriticalAck, busy = false, canFinalize = false, onFinalize }) {
  const [items, setItems] = useState(() => copyItems(order.items));
  const [criticalNotes, setCriticalNotes] = useState({});

  useEffect(() => {
    setItems(copyItems(order.items));
  }, [order]);

  function updateAnalyte(itemId, analyteId, patch) {
    setItems(current => current.map(item => item._id !== itemId ? item : {
      ...item,
      analytes: item.analytes.map(analyte => analyte._id === analyteId ? { ...analyte, ...patch } : analyte)
    }));
  }

  function submit(event) {
    event.preventDefault();
    onSave(items.map(item => ({
      itemId: item._id,
      analytes: item.analytes.map(({ _id, value, comment }) => ({ analyteId: _id, value: value || '', comment: comment || '' }))
    })));
  }

  const incomplete = items.some(item => item.analytes.some(analyte => analyte.required && !analyte.value?.trim()));
  const unresolvedCritical = items.some(item => item.analytes.some(analyte => analyte.flag?.startsWith('critical_') && !analyte.criticalAcknowledgedAt));

  return (
    <form className="result-entry-form" onSubmit={submit}>
      {items.map(item => (
        <section className="panel result-test-panel" key={item._id}>
          <div className="panel-heading result-test-heading">
            <div><p className="eyebrow">{item.code} · CATALOG VERSION {item.testVersion}</p><h2>{item.name}</h2><p className="quiet-text">{item.department} · {item.sampleType} · Barcode {item.barcode}</p></div>
            <StatusBadge status={item.specimenStatus} />
          </div>
          {item.specimenStatus !== 'received' && <p className="result-specimen-hold">Receive this specimen before entering results.</p>}
          <div className="result-parameter-grid">
            {item.analytes.map(analyte => (
              <div className="result-parameter-column" key={analyte._id}>
                <ResultAnalyteField itemId={item._id} analyte={analyte} disabled={item.specimenStatus !== 'received'} onChange={patch => updateAnalyte(item._id, analyte._id, patch)} />
                {analyte.flag?.startsWith('critical_') && <div className="critical-ack-form">
                  <label>Communication note<input value={criticalNotes[`${item._id}:${analyte._id}`] || analyte.criticalContactNote || ''} onChange={event => setCriticalNotes(current => ({ ...current, [`${item._id}:${analyte._id}`]: event.target.value }))} placeholder="Record who was contacted and when" maxLength="500" /></label>
                  <Button type="button" variant="outline" disabled={Boolean(analyte.criticalAcknowledgedAt)} onClick={() => onCriticalAck(item._id, analyte._id, criticalNotes[`${item._id}:${analyte._id}`] || analyte.criticalContactNote || '')}>{analyte.criticalAcknowledgedAt ? 'Communication recorded' : 'Record communication'}</Button>
                </div>}
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="result-form-actions">
        <p>{incomplete ? 'Complete required parameters to send this order for review.' : 'Required parameters are complete.'}{unresolvedCritical ? ' Critical-value communication is still required.' : ''}</p>
        <div><Button type="submit" variant="outline" busy={busy}>Save draft results</Button>{canFinalize && <Button type="button" onClick={onFinalize} disabled={incomplete || unresolvedCritical || busy}>{order.status === 'completed' ? 'Report released' : 'Finalize report'}</Button>}</div>
      </div>
    </form>
  );
}
