import QualityRecord from '../../models/QualityRecord.js';

export async function getQualityHolds(order) {
  const requirements = [];
  for (const item of order.items) {
    for (const analyte of item.analytes) {
      if (analyte.qualityControlRequired && analyte.value) {
        requirements.push({ item, analyte, enteredAt: analyte.enteredAt });
      }
    }
  }
  const holds = requirements
    .filter(requirement => !(requirement.enteredAt instanceof Date) || !Number.isFinite(requirement.enteredAt.getTime()))
    .map(({ item, analyte }) => `${item.code}: ${analyte.name}`);
  const timestamped = requirements.filter(requirement =>
    requirement.enteredAt instanceof Date && Number.isFinite(requirement.enteredAt.getTime())
  );
  if (!timestamped.length) return holds;

  const earliest = new Date(Math.min(...timestamped.map(requirement => requirement.enteredAt.getTime())));
  const latest = new Date(Math.max(...timestamped.map(requirement => requirement.enteredAt.getTime())));
  const testIds = [...new Set(timestamped.map(requirement => String(requirement.item.test)))];
  const testVersions = [...new Set(timestamped.map(requirement => requirement.item.testVersion))];
  const controls = await QualityRecord.find({
    branchId: order.branchId || 'main',
    test: { $in: testIds },
    testVersion: { $in: testVersions },
    status: 'passed',
    performedAt: { $lte: latest },
    validUntil: { $gte: earliest }
  }).select('test testVersion analyteDefinitionId performedAt validUntil');

  for (const { item, analyte, enteredAt } of timestamped) {
    const validControl = controls.some(control =>
      String(control.test) === String(item.test) &&
      control.testVersion === item.testVersion &&
      String(control.analyteDefinitionId) === String(analyte.definitionId) &&
      control.performedAt <= enteredAt && control.validUntil >= enteredAt
    );
    if (!validControl) holds.push(`${item.code}: ${analyte.name}`);
  }
  return holds;
}
