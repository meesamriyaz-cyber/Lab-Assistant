import { Plus, Trash2 } from 'lucide-react';
import Button from '../common/Button.jsx';

const emptyRange = () => ({ sex: 'any', ageMinDays: null, ageMaxDays: null, low: null, high: null, criticalLow: null, criticalHigh: null, text: '', effectiveFrom: null, effectiveTo: null });

function years(days) {
  return days == null ? '' : String(Math.round((Number(days) / 365.25) * 100) / 100);
}

function days(value) {
  return value === '' ? null : Math.round(Number(value) * 365.25);
}

export default function ReferenceRangesEditor({ ranges, onChange }) {
  function update(index, key, value) {
    onChange(ranges.map((range, rangeIndex) => rangeIndex === index ? { ...range, [key]: value } : range));
  }

  return (
    <div className="range-editor">
      <div className="range-editor-heading">
        <div><b>Reference intervals</b><small>Enter only intervals approved for your lab and method.</small></div>
        <Button type="button" variant="quiet" onClick={() => onChange([...ranges, emptyRange()])}><Plus size={13} /> Add interval</Button>
      </div>
      {!ranges.length && <p className="quiet-text">No interval configured. Results will not receive an automatic high/low flag.</p>}
      {ranges.map((range, index) => (
        <div className="range-row" key={index}>
          <label>Applies to
            <select value={range.sex || 'any'} onChange={event => update(index, 'sex', event.target.value)}>
              <option value="any">Any sex</option><option value="female">Female</option><option value="male">Male</option>
            </select>
          </label>
          <label>Age from (years)<input type="number" min="0" step="0.01" value={years(range.ageMinDays)} onChange={event => update(index, 'ageMinDays', days(event.target.value))} /></label>
          <label>Age to (years)<input type="number" min="0" step="0.01" value={years(range.ageMaxDays)} onChange={event => update(index, 'ageMaxDays', days(event.target.value))} /></label>
          <label>Low<input type="number" step="any" value={range.low ?? ''} onChange={event => update(index, 'low', event.target.value === '' ? null : Number(event.target.value))} /></label>
          <label>High<input type="number" step="any" value={range.high ?? ''} onChange={event => update(index, 'high', event.target.value === '' ? null : Number(event.target.value))} /></label>
          <label>Critical low<input type="number" step="any" value={range.criticalLow ?? ''} onChange={event => update(index, 'criticalLow', event.target.value === '' ? null : Number(event.target.value))} /></label>
          <label>Critical high<input type="number" step="any" value={range.criticalHigh ?? ''} onChange={event => update(index, 'criticalHigh', event.target.value === '' ? null : Number(event.target.value))} /></label>
          <label>Effective from<input type="date" value={range.effectiveFrom ? String(range.effectiveFrom).slice(0, 10) : ''} onChange={event => update(index, 'effectiveFrom', event.target.value || null)} /></label>
          <label>Effective to<input type="date" value={range.effectiveTo ? String(range.effectiveTo).slice(0, 10) : ''} onChange={event => update(index, 'effectiveTo', event.target.value || null)} /></label>
          <label className="range-text-field">Printed range text<input maxLength="200" value={range.text || ''} onChange={event => update(index, 'text', event.target.value)} placeholder="Optional text shown on the report" /></label>
          <button className="range-remove" type="button" aria-label="Remove interval" onClick={() => onChange(ranges.filter((_, rangeIndex) => rangeIndex !== index))}><Trash2 size={14} /></button>
        </div>
      ))}
    </div>
  );
}
