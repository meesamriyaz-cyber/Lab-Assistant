import { FlaskConical } from 'lucide-react';

export default function EmptyState({ title, description, icon: Icon = FlaskConical }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon"><Icon size={22} strokeWidth={1.7} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
