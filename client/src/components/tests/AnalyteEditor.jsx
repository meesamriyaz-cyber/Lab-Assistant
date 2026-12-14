import { Plus } from 'lucide-react';
import Button from '../common/Button.jsx';
import AnalyteRow from './AnalyteRow.jsx';

const emptyAnalyte = () => ({
  code: '', name: '', resultType: 'numeric', unit: '', precision: 2,
  options: [], referenceRanges: [], qualityControlRequired: false, qualityValidityHours: 24, required: true
});

export default function AnalyteEditor({ analytes, onChange }) {
  function update(index, value) {
    onChange(analytes.map((analyte, itemIndex) => itemIndex === index ? value : analyte));
  }

  function move(index, direction) {
    const next = [...analytes];
    const destination = index + direction;
    [next[index], next[destination]] = [next[destination], next[index]];
    onChange(next);
  }

  return (
    <section className="analyte-editor">
      <div className="analyte-editor-heading">
        <div><p className="eyebrow">REPORTABLE PARAMETERS</p><h3>Test parameters</h3><p className="quiet-text">Set the fields staff will complete for every order of this test.</p></div>
        <Button type="button" variant="outline" onClick={() => onChange([...analytes, emptyAnalyte()])}><Plus size={14} /> Add parameter</Button>
      </div>
      {!analytes.length && <div className="analyte-empty">Add at least one reportable parameter before this test can be ordered.</div>}
      {analytes.map((analyte, index) => (
        <AnalyteRow
          key={analyte._id || `new-${index}`}
          analyte={analyte}
          index={index}
          canMoveUp={index > 0}
          canMoveDown={index < analytes.length - 1}
          onChange={value => update(index, value)}
          onRemove={() => onChange(analytes.filter((_, itemIndex) => itemIndex !== index))}
          onMove={move}
        />
      ))}
    </section>
  );
}
