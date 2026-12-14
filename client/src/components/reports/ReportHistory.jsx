import { Link, useParams } from 'react-router-dom';
import { formatDateTime, uiConfig } from '../../config/ui.js';

export default function ReportHistory({ versions = [], currentVersion, selectedVersion }) {
  if (!versions.length) return null;
  const { orderId } = useParams();
  return <details className="report-history-panel screen-only">
    <summary>Version history <span className="count-chip">{versions.length}</span></summary>
    <div className="report-history-list">
      {[...versions].sort((a, b) => b.version - a.version).map(version => (
        <article className={`report-history-entry ${version.version === selectedVersion ? 'report-history-entry-selected' : ''}`} key={version.version}>
          <div className="report-history-entry-head">
            <b>Version {version.version} · {version.kind === 'correction' ? 'Corrected' : 'Original'}</b>
            <Link to={version.version === currentVersion ? `/reports/${orderId}` : `/reports/${orderId}?version=${version.version}`}>
              {version.version === selectedVersion ? 'Viewing' : 'View version'}
            </Link>
          </div>
          <small>{formatDateTime(version.releasedAt)} · {version.releasedBy?.name || 'Authorized reviewer'} · {uiConfig.roles[version.releasedBy?.role] || 'Reviewer'}</small>
          {version.reason && <p>Reason: {version.reason}</p>}
          {version.basedOnVersion && <small>Based on version {version.basedOnVersion}</small>}
          {version.contentHash && <code>SHA-256 · {version.contentHash.slice(0, 20)}…</code>}
        </article>
      ))}
    </div>
  </details>;
}
