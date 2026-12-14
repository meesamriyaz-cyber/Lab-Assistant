import { formatCurrency } from '../../config/ui.js';
import Button from '../common/Button.jsx';

export default function OrderForm({ patients, tests, onSubmit, onCancel, busy = false }) {
  return (
    <form className="stack-form order-form" onSubmit={onSubmit}>
      <label>Patient
        <select name="patientId" required defaultValue="">
          <option value="" disabled>Select a patient</option>
          {patients.map(patient => (
            <option key={patient._id} value={patient._id}>
              {patient.patientCode} · {patient.firstName} {patient.lastName}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="test-picker">
        <legend>Requested tests</legend>
        {tests.length ? (
          <div className="test-options">
            {tests.map(test => (
              <label className="test-option" key={test._id}>
                <input type="checkbox" name="testIds" value={test._id} disabled={!test.analytes?.length} />
                <span><b>{test.name}</b><small>{test.code} · {test.department}{test.analytes?.length ? ` · ${test.analytes.length} parameters` : ' · Configure parameters first'}</small></span>
                <strong>{formatCurrency(test.price)}</strong>
              </label>
            ))}
          </div>
        ) : <p className="quiet-text">No active tests in the catalog.</p>}
      </fieldset>
      <label>Order notes<input name="notes" maxLength="1000" placeholder="Optional collection or handling notes" /></label>
      <div className="form-actions">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy} disabled={!patients.length || !tests.some(test => test.analytes?.length)}>Create order</Button>
      </div>
    </form>
  );
}
