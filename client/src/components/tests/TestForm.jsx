import Button from '../common/Button.jsx';

export default function TestForm({ onSubmit, onCancel, busy = false }) {
  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <label>Test code<input name="code" required maxLength="30" /></label>
      <label>Test name<input name="name" required maxLength="160" /></label>
      <label>Department<input name="department" required maxLength="100" /></label>
      <label>Sample type<input name="sampleType" required maxLength="100" /></label>
      <label>Turnaround time (hours)<input name="turnaroundHours" type="number" min="0" max="8760" defaultValue="24" required /></label>
      <label>Price<input name="price" type="number" min="0" step="1" required /></label>
      <div className="form-actions field-span-two">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>Add test</Button>
      </div>
    </form>
  );
}
