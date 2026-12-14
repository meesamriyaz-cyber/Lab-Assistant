export default function LoadingLine({ label = 'Loading records' }) {
  return <div className="loading-line"><span className="loading-pulse" />{label}…</div>;
}
