import QualityControl from '../../models/QualityControl.js';
import QualityRecord from '../../models/QualityRecord.js';
import { defaultBranchId } from '../../config/branch.js';
import { demoScopeFor } from '../../config/demo.js';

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
  const testIds = [...new Set(timestamped.map(({ item }) => String(item.test)))];
  const testVersions = [...new Set(timestamped.map(({ item }) => item.testVersion))];
  const analyteIds = [...new Set(timestamped.map(({ analyte }) => String(analyte.definitionId)))];
  const controls = await QualityControl.find({
    branchId: order.branchId || defaultBranchId,
    ...demoScopeFor(order),
    test: { $in: testIds },
    testVersion: { $in: testVersions },
    analyteDefinitionId: { $in: analyteIds },
    status: { $in: ['approved', 'retired'] },
    approvedAt: { $lte: latest },
    $or: [{ retiredAt: null }, { retiredAt: { $gte: earliest } }]
  }).select('_id test testVersion analyteDefinitionId controlName approvedAt retiredAt');
  const controlIds = controls.map(control => control._id);
  const records = await QualityRecord.find({
    branchId: order.branchId || defaultBranchId,
    ...demoScopeFor(order),
    controlDefinition: { $in: controlIds },
    performedAt: { $lte: latest }
  }).select('controlDefinition status reviewStatus performedAt validUntil').sort({ performedAt: -1 });
  const recordsByControl = new Map();
  for (const record of records) {
    const id = String(record.controlDefinition);
    const group = recordsByControl.get(id) || [];
    group.push(record);
    recordsByControl.set(id, group);
  }

  for (const { item, analyte, enteredAt } of timestamped) {
    const eligible = controls.filter(control =>
      String(control.test) === String(item.test) &&
      control.testVersion === item.testVersion &&
      String(control.analyteDefinitionId) === String(analyte.definitionId) &&
      control.approvedAt <= enteredAt && (!control.retiredAt || control.retiredAt >= enteredAt)
    );
    const missingControls = eligible.length === 0 || eligible.some(control => {
      const latestRecord = (recordsByControl.get(String(control._id)) || [])
        .find(record => record.performedAt <= enteredAt);
      return !latestRecord || latestRecord.status !== 'passed' || latestRecord.reviewStatus !== 'accepted' || latestRecord.validUntil < enteredAt;
    });
    if (missingControls) holds.push(`${item.code}: ${analyte.name}`);
  }
  return [...new Set(holds)];
}
