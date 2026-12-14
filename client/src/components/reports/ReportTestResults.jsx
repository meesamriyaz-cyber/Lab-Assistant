import { formatDateTime } from '../../config/ui.js';

const flags = {
  low: 'Low',
  high: 'High',
  critical_low: 'Critical low',
  critical_high: 'Critical high'
};

function referenceText(range, unit) {
  if (!range) return '—';
  if (range.text) return range.text;
  if (range.low == null && range.high == null) return '—';
  return `${range.low ?? '—'} – ${range.high ?? '—'}${unit ? ` ${unit}` : ''}`;
}

export default function ReportTestResults({ item }) {
  return (
    <section className="report-test" key={item._id}>
      <div className="report-test-heading">
        <div><p>{item.code} · {item.department}</p><h2>{item.name}</h2></div>
        <div><span>Specimen</span><b>{item.sampleType}</b>{item.specimenStatusChangedAt && <small>Received {formatDateTime(item.specimenStatusChangedAt)}</small>}</div>
      </div>
      <table className="report-results-table">
        <thead><tr><th>Parameter</th><th>Result</th><th>Unit</th><th>Reference interval</th><th>Flag</th></tr></thead>
        <tbody>
          {[...item.analytes].sort((a, b) => a.displayOrder - b.displayOrder).map(analyte => (
            <tr key={analyte._id}>
              <td><b>{analyte.name}</b>{analyte.comment && <small>{analyte.comment}</small>}</td>
              <td className="report-result-value">{analyte.value || '—'}</td>
              <td>{analyte.unit || '—'}</td>
              <td>{referenceText(analyte.referenceRange, analyte.unit)}</td>
              <td className={analyte.flag?.startsWith('critical_') ? 'report-critical-flag' : ''}>{flags[analyte.flag] || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="report-method-line">{item.method && <>Method: {item.method} · </>}Catalog version {item.testVersion}</p>
    </section>
  );
}
