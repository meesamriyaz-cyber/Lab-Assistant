import { useMemo, useState } from 'react';
import Button from '../common/Button.jsx';

export default function QualityForm({ controls, onSubmit, onCancel, busy = false }) {
  const approvedControls = [...controls].filter(control => control.status === 'approved').sort((first, second) => {
    const latestFirst = first.testVersion === first.test?.version;
    const latestSecond = second.testVersion === second.test?.version;
    return Number(latestSecond) - Number(latestFirst) || first.test?.code?.localeCompare(second.test?.code || '') || first.analyteName.localeCompare(second.analyteName);
  });
  const [controlId, setControlId] = useState('');
  const selectedControl = useMemo(() => approvedControls.find(control => control._id === controlId), [approvedControls, controlId]);
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      controlId,
      observedValue: form.get('observedValue'),
      performedAt: form.get('performedAt') ? new Date(form.get('performedAt')).toISOString() : undefined,
      actionTaken: form.get('actionTaken')
    });
  }

  return (
    <form className="form-grid quality-form" onSubmit={submit}>
      <label className="field-span-two">Approved control definition
        <select required value={controlId} onChange={event => setControlId(event.target.value)}>
          <option value="">Choose an approved control</option>
          {approvedControls.map(control => <option key={control._id} value={control._id}>{control.test?.code} · v{control.testVersion} · {control.analyteName} · {control.controlName} · lot {control.lotNumber}{control.instrument ? ` · ${control.instrument}` : ''}</option>)}
        </select>
      </label>
      {selectedControl && <div className="quality-approved-limits field-span-two">
        <span>Approved limits</span>
        <strong>{selectedControl.resultType === 'numeric' ? `${selectedControl.expectedLow} – ${selectedControl.expectedHigh} ${selectedControl.unit}` : selectedControl.expectedValue}</strong>
        <small>{selectedControl.validityHours} hours maximum validity · definition v{selectedControl.version}</small>
      </div>}
      <label>Performed at<input name="performedAt" type="datetime-local" /></label>
      {selectedControl?.resultType === 'numeric' ? <label>Observed value ({selectedControl.unit || 'no unit configured'})<input name="observedValue" type="number" step="any" required /></label> : <label>Observed control result
        {selectedControl?.resultType === 'qualitative' && selectedControl.options?.length
          ? <select name="observedValue" required defaultValue=""><option value="">Choose result</option>{selectedControl.options.map(option => <option key={option} value={option}>{option}</option>)}</select>
          : <input name="observedValue" maxLength="500" required />}
      </label>}
      <label className="quality-action-field field-span-two">Corrective action<textarea name="actionTaken" maxLength="1000" rows="2" placeholder="Required when the control is outside its approved limits" /></label>
      <p className="quality-form-note field-span-two">Every observation stays pending until a different authorized reviewer reviews it. Only an accepted passing observation can satisfy a report hold.</p>
      <div className="form-actions field-span-two">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy} disabled={!selectedControl}>Save QC observation</Button>
      </div>
    </form>
  );
}
