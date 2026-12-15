import { useMemo, useState } from 'react';
import Button from '../common/Button.jsx';

export default function QualityControlForm({ tests, onSubmit, onCancel, busy = false }) {
  const [testId, setTestId] = useState('');
  const selectedTest = useMemo(() => tests.find(test => test._id === testId), [tests, testId]);
  const [analyteId, setAnalyteId] = useState('');
  const selectedAnalyte = selectedTest?.analytes?.find(analyte => analyte._id === analyteId);

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const expectedLow = form.get('expectedLow');
    const expectedHigh = form.get('expectedHigh');
    onSubmit({
      testId,
      analyteId,
      instrument: form.get('instrument'),
      controlName: form.get('controlName'),
      lotNumber: form.get('lotNumber'),
      expectedValue: form.get('expectedValue') || '',
      expectedLow: expectedLow === '' ? null : Number(expectedLow),
      expectedHigh: expectedHigh === '' ? null : Number(expectedHigh),
      validityHours: Number(form.get('validityHours'))
    });
  }

  const numeric = selectedAnalyte?.resultType === 'numeric';
  const qualitative = selectedAnalyte?.resultType === 'qualitative';

  function changeTest(id) {
    setTestId(id);
    setAnalyteId('');
  }

  return (
    <form className="form-grid quality-form" onSubmit={submit}>
      <label>Test or panel
        <select required value={testId} onChange={event => changeTest(event.target.value)}>
          <option value="">Choose a test</option>
          {tests.filter(test => test.isActive && test.analytes?.length).map(test => <option key={test._id} value={test._id}>{test.code} · {test.name} · v{test.version}</option>)}
        </select>
      </label>
      <label>Parameter
        <select required value={analyteId} onChange={event => setAnalyteId(event.target.value)} disabled={!selectedTest}>
          <option value="">Choose a parameter</option>
          {selectedTest?.analytes?.map(analyte => <option key={analyte._id} value={analyte._id}>{analyte.name}{analyte.qualityControlRequired ? ' · QC required' : ''}</option>)}
        </select>
      </label>
      <label>Control material<input name="controlName" maxLength="120" required /></label>
      <label>Control lot number<input name="lotNumber" maxLength="100" required /></label>
      <label>Instrument or bench<input name="instrument" maxLength="120" placeholder="Leave blank if not instrument-specific" /></label>
      <label>QC valid for (hours)<input name="validityHours" type="number" min="1" max="168" defaultValue="24" required /></label>
      {selectedAnalyte && (numeric ? <>
        <label>Approved expected low ({selectedAnalyte.unit || 'no unit configured'})<input name="expectedLow" type="number" step="any" required /></label>
        <label>Approved expected high<input name="expectedHigh" type="number" step="any" required /></label>
      </> : <label>Approved expected result
        {qualitative ? <select name="expectedValue" required defaultValue=""><option value="">Choose expected result</option>{selectedAnalyte.options.map(option => <option key={option} value={option}>{option}</option>)}</select> : <input name="expectedValue" maxLength="500" required />}
      </label>)}
      <p className="quality-form-note field-span-two">A second authorized reviewer must approve this definition before technicians can record an observation against it.</p>
      <div className="form-actions field-span-two">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy} disabled={!selectedAnalyte}>Submit for review</Button>
      </div>
    </form>
  );
}
