import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import ReferenceRangesEditor from './ReferenceRangesEditor.jsx';

export default function AnalyteRow({ analyte, index, canMoveUp, canMoveDown, onChange, onRemove, onMove }) {
  function set(field, value) {
    onChange({ ...analyte, [field]: value });
  }

  const optionsText = (analyte.options || []).join(', ');

  return (
    <fieldset className="analyte-card">
      <legend>Parameter {String(index + 1).padStart(2, '0')}</legend>
      <div className="analyte-grid">
        <label>Parameter name<input required maxLength="120" value={analyte.name} onChange={event => set('name', event.target.value)} placeholder="Name on the report" /></label>
        <label>Code<input maxLength="30" value={analyte.code || ''} onChange={event => set('code', event.target.value.toUpperCase())} placeholder="Optional code" /></label>
        <label>Result type
          <select value={analyte.resultType} onChange={event => set('resultType', event.target.value)}>
            <option value="numeric">Number</option><option value="text">Text</option><option value="qualitative">Qualitative</option>
          </select>
        </label>
        <label>Unit<input maxLength="40" value={analyte.unit || ''} onChange={event => set('unit', event.target.value)} placeholder="For example, unit as approved by the lab" /></label>
        {analyte.resultType === 'numeric' && <label>Decimal places<input type="number" min="0" max="6" step="1" value={analyte.precision ?? 2} onChange={event => set('precision', Number(event.target.value))} /></label>}
        {analyte.resultType === 'qualitative' && <label className="field-span-two">Allowed results, comma separated<input required value={optionsText} onChange={event => set('options', event.target.value.split(',').map(option => option.trim()).filter(Boolean))} placeholder="Use the exact choices staff may enter" /></label>}
        <label className="analyte-required"><input type="checkbox" checked={analyte.required !== false} onChange={event => set('required', event.target.checked)} /> Required before report release</label>
        <label className="analyte-required"><input type="checkbox" checked={Boolean(analyte.qualityControlRequired)} onChange={event => set('qualityControlRequired', event.target.checked)} /> QC required before release</label>
        <label>QC validity (hours)<input type="number" min="1" max="168" value={analyte.qualityValidityHours ?? 24} onChange={event => set('qualityValidityHours', Number(event.target.value))} disabled={!analyte.qualityControlRequired} required={analyte.qualityControlRequired} /></label>
      </div>
      {analyte.resultType === 'numeric' && <ReferenceRangesEditor ranges={analyte.referenceRanges || []} onChange={referenceRanges => set('referenceRanges', referenceRanges)} />}
      <div className="analyte-actions">
        <button type="button" aria-label="Move parameter up" disabled={!canMoveUp} onClick={() => onMove(index, -1)}><ChevronUp size={15} /></button>
        <button type="button" aria-label="Move parameter down" disabled={!canMoveDown} onClick={() => onMove(index, 1)}><ChevronDown size={15} /></button>
        <button type="button" className="analyte-delete" aria-label="Remove parameter" onClick={onRemove}><Trash2 size={14} /><span>Remove</span></button>
      </div>
    </fieldset>
  );
}
