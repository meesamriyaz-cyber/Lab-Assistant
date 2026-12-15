import { FlaskConical } from 'lucide-react';

export default function DemoDataNotice() {
  return (
    <aside className="demo-data-notice" role="note">
      <span className="demo-data-notice-icon"><FlaskConical size={16} /></span>
      <div>
        <strong>Synthetic demo workspace</strong>
        <p>Patients, results, and reference intervals here are sample fixtures, not clinical records.</p>
      </div>
      <span className="demo-data-tag">DEMO ONLY</span>
    </aside>
  );
}
