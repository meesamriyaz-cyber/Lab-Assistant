import Button from '../common/Button.jsx';
import { uiConfig } from '../../config/ui.js';

export default function StaffForm({ currentUser, onSubmit, onCancel, busy = false }) {
  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <label>Full name<input name="name" required maxLength="120" /></label>
      <label>Work email<input name="email" type="email" required /></label>
      <label>Temporary password<input name="password" type="password" minLength="12" required autoComplete="new-password" /></label>
      <label>Role
        <select name="role" defaultValue="receptionist">
          {Object.entries(uiConfig.roles)
            .filter(([role]) => role !== 'owner' || currentUser.role === 'owner')
            .map(([role, label]) => <option key={role} value={role}>{label}</option>)}
        </select>
      </label>
      <div className="form-actions field-span-two">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>Create account</Button>
      </div>
    </form>
  );
}
