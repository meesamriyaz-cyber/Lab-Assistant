import { useEffect, useState } from 'react';
import Button from '../common/Button.jsx';
import AnalyteEditor from './AnalyteEditor.jsx';

const emptyTest = {
  code: '', name: '', department: '', sampleType: '', container: '', minimumVolume: '',
  collectionInstructions: '', patientPreparation: '', method: '', turnaroundHours: 24,
  price: '', analytes: [], isActive: true
};

export default function TestForm({ initialValues, onSubmit, onCancel, busy = false }) {
  const [fields, setFields] = useState(emptyTest);
  const [analytes, setAnalytes] = useState([]);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const next = initialValues ? {
      ...emptyTest,
      ...initialValues,
      price: initialValues.price ?? '',
      analytes: undefined
    } : emptyTest;
    setFields(next);
    setAnalytes((initialValues?.analytes || []).map(analyte => ({
      ...analyte,
      options: [...(analyte.options || [])],
      referenceRanges: (analyte.referenceRanges || []).map(range => ({ ...range }))
    })));
    setFormError('');
  }, [initialValues]);

  function set(field, value) {
    setFields(current => ({ ...current, [field]: value }));
  }

  function submit(event) {
    event.preventDefault();
    if (!analytes.length) {
      setFormError('Add at least one reportable parameter before saving this test.');
      return;
    }
    setFormError('');
    onSubmit({
      ...fields,
      turnaroundHours: Number(fields.turnaroundHours),
      price: Number(fields.price),
      analytes: analytes.map((analyte, displayOrder) => ({ ...analyte, displayOrder }))
    });
  }

  return (
    <form className="catalog-form" onSubmit={submit}>
      <div className="form-grid catalog-fields">
        <label>Test code<input required maxLength="30" value={fields.code} onChange={event => set('code', event.target.value.toUpperCase())} placeholder="For example, TEST-01" /></label>
        <label>Test or panel name<input required maxLength="160" value={fields.name} onChange={event => set('name', event.target.value)} /></label>
        <label>Department<input required maxLength="100" value={fields.department} onChange={event => set('department', event.target.value)} /></label>
        <label>Specimen type<input required maxLength="100" value={fields.sampleType} onChange={event => set('sampleType', event.target.value)} placeholder="As defined by the lab" /></label>
        <label>Container or tube<input maxLength="100" value={fields.container} onChange={event => set('container', event.target.value)} /></label>
        <label>Minimum volume<input maxLength="50" value={fields.minimumVolume} onChange={event => set('minimumVolume', event.target.value)} placeholder="Number and unit, if applicable" /></label>
        <label>Method<input maxLength="120" value={fields.method} onChange={event => set('method', event.target.value)} /></label>
        <label>Turnaround time (hours)<input type="number" min="0" max="8760" value={fields.turnaroundHours} onChange={event => set('turnaroundHours', event.target.value)} required /></label>
        <label>Price<input type="number" min="0" step="0.01" value={fields.price} onChange={event => set('price', event.target.value)} required /></label>
        <label className="catalog-textarea-field">Collection instructions<textarea maxLength="500" rows="2" value={fields.collectionInstructions} onChange={event => set('collectionInstructions', event.target.value)} /></label>
        <label className="catalog-textarea-field">Patient preparation<textarea maxLength="500" rows="2" value={fields.patientPreparation} onChange={event => set('patientPreparation', event.target.value)} /></label>
        {initialValues && <label className="analyte-required"><input type="checkbox" checked={fields.isActive !== false} onChange={event => set('isActive', event.target.checked)} /> Active in the catalog</label>}
      </div>

      <AnalyteEditor analytes={analytes} onChange={setAnalytes} />
      {formError && <p className="feedback feedback-error" role="alert">{formError}</p>}
      <div className="form-actions catalog-actions">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>{initialValues ? 'Save test version' : 'Add test'}</Button>
      </div>
    </form>
  );
}
