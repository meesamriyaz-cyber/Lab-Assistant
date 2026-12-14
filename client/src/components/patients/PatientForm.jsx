import Button from '../common/Button.jsx';

export default function PatientForm({ onSubmit, onCancel, busy = false }) {
  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <label>First name<input name="firstName" required maxLength="80" /></label>
      <label>Last name<input name="lastName" required maxLength="80" /></label>
      <label>Date of birth<input name="dateOfBirth" type="date" /></label>
      <label>Sex
        <select name="sex" defaultValue="unspecified">
          <option value="unspecified">Prefer not to say</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label>Phone<input name="phone" type="tel" maxLength="30" /></label>
      <label>Email<input name="email" type="email" maxLength="160" /></label>
      <label className="field-span-two">Address<input name="address" maxLength="500" /></label>
      <div className="form-actions field-span-two">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>Save patient</Button>
      </div>
    </form>
  );
}
