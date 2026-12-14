import Button from '../common/Button.jsx';

function rangeLabel(analyte) {
  const range = analyte.referenceRange;
  if (!range) return 'No reference interval configured';
  if (range.text) return range.text;
  if (range.low == null && range.high == null) return 'No numeric interval configured';
  return `${range.low ?? '—'} – ${range.high ?? '—'}${analyte.unit ? ` ${analyte.unit}` : ''}`;
}

export default function ReportCorrectionForm({ report, onSubmit, onCancel, busy = false }) {
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const items = report.items.map(item => ({
      itemId: item._id,
      analytes: item.analytes.map(analyte => ({
        analyteId: analyte._id,
        value: String(form.get(`value-${item._id}-${analyte._id}`) ?? '').trim(),
        comment: String(form.get(`comment-${item._id}-${analyte._id}`) ?? '').trim()
      }))
    }));
    onSubmit({
      reason: form.get('reason'),
      criticalCommunicationNote: form.get('criticalCommunicationNote') || '',
      items
    });
  }

  return (
    <form className="report-correction-form" onSubmit={submit}>
      <p className="correction-warning">This creates a new report version. The released report and its values remain in the version history.</p>
      {report.items.map(item => (
        <section className="panel correction-test-panel" key={item._id}>
          <div className="panel-heading"><div><p className="eyebrow">{item.code} · {item.department}</p><h2>{item.name}</h2><small>{item.sampleType} · {item.method || 'Method not specified'}</small></div></div>
          <div className="correction-parameters">
            {item.analytes.map(analyte => {
              const name = `value-${item._id}-${analyte._id}`;
              return <div className="correction-parameter" key={analyte._id}>
                <div className="correction-parameter-label"><b>{analyte.name}</b><small>{rangeLabel(analyte)}</small></div>
                {analyte.resultType === 'qualitative'
                  ? <select name={name} defaultValue={analyte.value} required={analyte.required}><option value="">Choose a result</option>{analyte.options.map(option => <option key={option} value={option}>{option}</option>)}</select>
                  : <input name={name} type={analyte.resultType === 'numeric' ? 'number' : 'text'} step={analyte.resultType === 'numeric' ? 'any' : undefined} defaultValue={analyte.value} required={analyte.required} />}
                <label className="correction-comment">Result comment<input name={`comment-${item._id}-${analyte._id}`} maxLength="1000" defaultValue={analyte.comment || ''} /></label>
              </div>;
            })}
          </div>
        </section>
      ))}
      <section className="panel correction-reason-panel">
        <label>Correction reason<textarea name="reason" minLength="3" maxLength="500" rows="3" required placeholder="Explain why the released report needs correction" /></label>
        <label>Critical-result communication note<textarea name="criticalCommunicationNote" maxLength="500" rows="2" placeholder="Required if a corrected value is critical" /></label>
      </section>
      <div className="form-actions correction-actions">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>Release corrected report</Button>
      </div>
    </form>
  );
}
