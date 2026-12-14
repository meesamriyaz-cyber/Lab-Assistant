import { AlertTriangle, CheckCircle2 } from 'lucide-react';

function rangeLabel(range, unit) {
  if (!range) return 'No reference interval configured';
  if (range.text) return range.text;
  if (range.low == null && range.high == null) return 'No numeric limits configured';
  const low = range.low == null ? '—' : range.low;
  const high = range.high == null ? '—' : range.high;
  return `${low} – ${high}${unit ? ` ${unit}` : ''}`;
}

export default function ResultAnalyteField({ itemId, analyte, onChange, disabled = false }) {
  const fieldId = `${itemId}-${analyte._id}`;
  const isCritical = analyte.flag?.startsWith('critical_');
  const hasRange = analyte.referenceRange && (
    analyte.referenceRange.text || analyte.referenceRange.low != null || analyte.referenceRange.high != null
  );

  return (
    <div className={`result-parameter ${isCritical ? 'result-parameter-critical' : ''}`}>
      <div className="result-parameter-heading">
        <div><label htmlFor={fieldId}>{analyte.name}{analyte.required && <i aria-label="required"> *</i>}</label><small>{analyte.code || 'REPORTABLE PARAMETER'}{analyte.unit ? ` · ${analyte.unit}` : ''}</small></div>
        {analyte.flag ? <span className={`result-flag result-flag-${analyte.flag}`}>{isCritical && <AlertTriangle size={12} />}{analyte.flag.replaceAll('_', ' ')}</span> : hasRange ? <span className="result-normal"><CheckCircle2 size={12} /> Within configured range</span> : <span className="result-reference">No configured flag</span>}
      </div>
      {analyte.resultType === 'qualitative' ? (
        <select id={fieldId} value={analyte.value || ''} onChange={event => onChange({ value: event.target.value })} required={analyte.required} disabled={disabled}>
          <option value="">Choose a result</option>
          {(analyte.options || []).map(option => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : analyte.resultType === 'numeric' ? (
        <input id={fieldId} type="number" step={analyte.precision === 0 ? '1' : `0.${'0'.repeat(Math.max(0, analyte.precision - 1))}1`} value={analyte.value || ''} onChange={event => onChange({ value: event.target.value })} required={analyte.required} disabled={disabled} />
      ) : (
        <textarea id={fieldId} rows="2" maxLength="5000" value={analyte.value || ''} onChange={event => onChange({ value: event.target.value })} required={analyte.required} disabled={disabled} />
      )}
      <small className="result-reference">Reference: {rangeLabel(analyte.referenceRange, analyte.unit)}</small>
      <label className="result-comment">Parameter comment<input maxLength="1000" value={analyte.comment || ''} onChange={event => onChange({ comment: event.target.value })} placeholder="Optional report comment" disabled={disabled} /></label>
      {isCritical && <p className="critical-note">{analyte.criticalAcknowledgedAt ? `Communication recorded: ${analyte.criticalContactNote}` : 'Communication must be documented before report release.'}</p>}
    </div>
  );
}
