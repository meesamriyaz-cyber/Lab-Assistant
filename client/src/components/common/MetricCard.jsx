export default function MetricCard({ label, value, context, icon: Icon, accent = 'teal' }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon accent-${accent}`}><Icon size={18} strokeWidth={1.8} /></div>
      <p>{label}</p>
      <strong>{value ?? '—'}</strong>
      <span>{context}</span>
    </article>
  );
}
