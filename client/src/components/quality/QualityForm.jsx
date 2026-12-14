import { useMemo, useState } from 'react';
import Button from '../common/Button.jsx';

export default function QualityForm({ tests, onSubmit, onCancel, busy = false }) {
  const [testId, setTestId] = useState('');
  const selectedTest = useMemo(() => tests.find(test => test._id === testId), [tests, testId]);
  const analytes = selectedTest?.analytes || [];
  const [analyteId, setAnalyteId] = useState('');
  const selectedAnalyte = analytes.find(analyte => analyte._id === analyteId);

  function changeTest(id) {
    setTestId(id);
    setAnalyteId('');
  }

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const expectedLow = form.get('expectedLow');
    const expectedHigh = form.get('expectedHigh');
    const payload = {
      testId,
      analyteId,
      instrument: form.get('instrument'),
      controlName: form.get('controlName'),
      lotNumber: form.get('lotNumber'),
      observedValue: form.get('observedValue'),
      expectedValue: form.get('expectedValue') || '',
      expectedLow: expectedLow == null || expectedLow === '' ? null : Number(expectedLow),
      expectedHigh: expectedHigh == null || expectedHigh === '' ? null : Number(expectedHigh),
      performedAt: form.get('performedAt') ? new Date(form.get('performedAt')).toISOString() : undefined,
      actionTaken: form.get('actionTaken')
    };
    onSubmit(payload);
  }

  const numeric = selectedAnalyte?.resultType === 'numeric';
  const qualitative = selectedAnalyte?.resultType === 'qualitative';

  return (
    <form className="form-grid quality-form" onSubmit={submit}>
      <label>Test or panel
        <select required value={testId} onChange={event => changeTest(event.target.value)}>
          <option value="">Choose a test</option>
          {tests.filter(test => test.analytes?.length).map(test => <option key={test._id} value={test._id}>{test.code} · {test.name} · v{test.version}</option>)}
        </select>
      </label>
      <label>Parameter
        <select required value={analyteId} onChange={event => setAnalyteId(event.target.value)} disabled={!selectedTest}>
          <option value="">Choose a parameter</option>
          {analytes.map(analyte => <option key={analyte._id} value={analyte._id}>{analyte.name}{analyte.qualityControlRequired ? ' · QC required' : ''}</option>)}
        </select>
      </label>
      <label>Control material<input name="controlName" maxLength="120" required /></label>
      <label>Control lot number<input name="lotNumber" maxLength="100" required /></label>
      <label>Instrument or bench<input name="instrument" maxLength="120" /></label>
      <label>Performed at<input name="performedAt" type="datetime-local" /></label>
      {selectedAnalyte && (numeric ? <>
        <label>Observed control value ({selectedAnalyte.unit || 'no unit configured'})<input name="observedValue" type="number" step="any" required /></label>
        <label>Expected low<input name="expectedLow" type="number" step="any" required /></label>
        <label>Expected high<input name="expectedHigh" type="number" step="any" required /></label>
      </> : <>
        <label>Observed control result{qualitative ? <select name="observedValue" required defaultValue=""><option value="">Choose result</option>{selectedAnalyte.options.map(option => <option key={option} value={option}>{option}</option>)}</select> : <input name="observedValue" maxLength="500" required />}</label>
        <label>Expected control result{qualitative ? <select name="expectedValue" required defaultValue=""><option value="">Choose expected result</option>{selectedAnalyte.options.map(option => <option key={option} value={option}>{option}</option>)}</select> : <input name="expectedValue" maxLength="500" required />}</label>
      </>)}
      <label className="quality-action-field">Corrective action<textarea name="actionTaken" maxLength="1000" rows="2" placeholder="Required when the control is outside its approved limits" /></label>
      <div className="form-actions field-span-two">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy} disabled={!selectedAnalyte}>Save QC record</Button>
      </div>
    </form>
  );
}
