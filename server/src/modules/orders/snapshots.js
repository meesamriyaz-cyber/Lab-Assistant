const dayInMs = 24 * 60 * 60 * 1000;

export function applicableReferenceRange(analyte, patient, orderDate) {
  const ranges = analyte.referenceRanges || [];
  if (!ranges.length) return null;

  const dateParts = new Intl.DateTimeFormat('en', {
    timeZone: process.env.CENTRE_TIME_ZONE || 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(orderDate).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
  const localDate = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;

  const calculatedAgeDays = patient.dateOfBirth
    ? Math.floor((orderDate.getTime() - new Date(patient.dateOfBirth).getTime()) / dayInMs)
    : null;
  const ageDays = calculatedAgeDays != null && calculatedAgeDays >= 0 ? calculatedAgeDays : null;
  const patientSex = ['female', 'male'].includes(patient.sex) ? patient.sex : 'any';
  const matches = ranges.filter(range => {
    const sexMatches = range.sex === 'any' || range.sex === patientSex;
    const ageMatches = ageDays == null
      ? range.ageMinDays == null && range.ageMaxDays == null
      : (range.ageMinDays == null || ageDays >= range.ageMinDays) &&
        (range.ageMaxDays == null || ageDays <= range.ageMaxDays);
    const from = range.effectiveFrom ? new Date(range.effectiveFrom).toISOString().slice(0, 10) : null;
    const to = range.effectiveTo ? new Date(range.effectiveTo).toISOString().slice(0, 10) : null;
    const dateMatches = (!from || from <= localDate) && (!to || to >= localDate);
    return sexMatches && ageMatches && dateMatches;
  });

  matches.sort((left, right) => {
    const sexSpecificity = Number(right.sex !== 'any') - Number(left.sex !== 'any');
    if (sexSpecificity) return sexSpecificity;
    const leftSpan = (left.ageMaxDays ?? Infinity) - (left.ageMinDays ?? 0);
    const rightSpan = (right.ageMaxDays ?? Infinity) - (right.ageMinDays ?? 0);
    return leftSpan - rightSpan;
  });

  if (!matches.length) return null;
  const { _id, sex, ageMinDays, ageMaxDays, low, high, criticalLow, criticalHigh, text, effectiveFrom, effectiveTo } = matches[0];
  return { definitionId: _id, sex, ageMinDays, ageMaxDays, low, high, criticalLow, criticalHigh, text, effectiveFrom, effectiveTo };
}

export function snapshotTest(test, patient, orderDate) {
  return {
    test: test._id,
    testVersion: test.version,
    code: test.code,
    name: test.name,
    department: test.department,
    method: test.method,
    sampleType: test.sampleType,
    container: test.container,
    minimumVolume: test.minimumVolume,
    collectionInstructions: test.collectionInstructions,
    patientPreparation: test.patientPreparation,
    turnaroundHours: test.turnaroundHours,
    price: test.price,
    specimenStatus: 'pending',
    analytes: [...(test.analytes || [])]
      .sort((left, right) => left.displayOrder - right.displayOrder)
      .map(analyte => ({
        definitionId: analyte._id,
        code: analyte.code,
        name: analyte.name,
        resultType: analyte.resultType,
        unit: analyte.unit,
        precision: analyte.precision,
        options: analyte.options,
        qualityControlRequired: analyte.qualityControlRequired,
        qualityValidityHours: analyte.qualityValidityHours,
        required: analyte.required,
        displayOrder: analyte.displayOrder,
        referenceRange: applicableReferenceRange(analyte, patient, orderDate),
        value: '',
        comment: '',
        flag: '',
        history: []
      }))
  };
}
