export function valueFlag(analyte, value) {
  if (analyte.resultType !== 'numeric' || value === '') return '';
  const number = Number(value);
  const range = analyte.referenceRange;
  if (!range) return '';
  if (range.criticalLow != null && number <= range.criticalLow) return 'critical_low';
  if (range.criticalHigh != null && number >= range.criticalHigh) return 'critical_high';
  if (range.low != null && number < range.low) return 'low';
  if (range.high != null && number > range.high) return 'high';
  return '';
}

export function checkValue(analyte, value) {
  if (analyte.required && value === '') return `${analyte.name} is required.`;
  if (value === '') return '';
  if (analyte.resultType === 'numeric' && !Number.isFinite(Number(value))) {
    return `${analyte.name} must be a number.`;
  }
  if (analyte.resultType === 'qualitative' && !analyte.options.includes(value)) {
    return `${analyte.name} must match one of its configured options.`;
  }
  return '';
}

export function allRequiredResultsComplete(order) {
  return order.items.every(item => item.analytes.every(analyte => !analyte.required || analyte.value.trim() !== ''));
}
