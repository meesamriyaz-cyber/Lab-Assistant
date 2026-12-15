import { Router } from 'express';
import { z } from 'zod';
import QualityRecord from '../../models/QualityRecord.js';
import Test from '../../models/Test.js';
import { allowRoles } from '../../middleware/auth.js';
import { recordAuditEvent } from '../audit/events.js';

const router = Router();
const createSchema = z.object({
  testId: z.string().min(1),
  analyteId: z.string().min(1),
  instrument: z.string().trim().max(120).optional().default(''),
  controlName: z.string().trim().min(1).max(120),
  lotNumber: z.string().trim().min(1).max(100),
  observedValue: z.string().trim().min(1).max(500),
  expectedValue: z.string().trim().max(500).optional().default(''),
  expectedLow: z.number().nullable().optional(),
  expectedHigh: z.number().nullable().optional(),
  performedAt: z.iso.datetime().optional(),
  actionTaken: z.string().trim().max(1000).optional().default('')
}).superRefine((record, context) => {
  if (record.expectedLow != null && record.expectedHigh != null && record.expectedLow > record.expectedHigh) {
    context.addIssue({ code: 'custom', path: ['expectedHigh'], message: 'Expected high must be greater than expected low.' });
  }
});

router.get('/records', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter = {};
  if (req.query.testId) filter.test = req.query.testId;
  if (['passed', 'failed'].includes(req.query.status)) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    QualityRecord.find(filter).populate('test', 'code name').populate('recordedBy', 'name')
      .sort({ performedAt: -1 }).skip((page - 1) * limit).limit(limit),
    QualityRecord.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

router.post('/records', allowRoles('owner', 'admin', 'lab_technician'), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Check the control observation and expected limits.' });
  const test = await Test.findById(parsed.data.testId);
  if (!test?.isActive) return res.status(404).json({ message: 'Active test not found.' });
  const analyte = test.analytes.id(parsed.data.analyteId);
  if (!analyte) return res.status(404).json({ message: 'Test parameter not found.' });
  let passed;
  let observedValue = parsed.data.observedValue;
  let expectedValue = parsed.data.expectedValue;
  let expectedLow = parsed.data.expectedLow ?? null;
  let expectedHigh = parsed.data.expectedHigh ?? null;

  if (analyte.resultType === 'numeric') {
    const observed = Number(observedValue);
    if (!Number.isFinite(observed) || expectedLow == null || expectedHigh == null) {
      return res.status(400).json({ message: 'Numeric controls need a number and both expected limits.' });
    }
    passed = observed >= expectedLow && observed <= expectedHigh;
  } else {
    if (!expectedValue) return res.status(400).json({ message: 'Enter the expected control result.' });
    if (analyte.resultType === 'qualitative' && !analyte.options.includes(expectedValue)) {
      return res.status(400).json({ message: 'The expected control result must be one of the configured options.' });
    }
    passed = observedValue === expectedValue;
    expectedLow = null;
    expectedHigh = null;
  }

  if (!passed && !parsed.data.actionTaken) {
    return res.status(400).json({ message: 'Record the corrective action for an out-of-range control.' });
  }
  const performedAt = parsed.data.performedAt ? new Date(parsed.data.performedAt) : new Date();
  if (!Number.isFinite(performedAt.getTime()) || performedAt > new Date()) {
    return res.status(400).json({ message: 'The QC performance time must be valid and cannot be in the future.' });
  }
  const validUntil = new Date(performedAt.getTime() + (analyte.qualityValidityHours || 24) * 60 * 60 * 1000);
  const item = await QualityRecord.create({
    branchId: req.user.branchId || 'main',
    test: test._id,
    testVersion: test.version,
    analyteDefinitionId: analyte._id,
    analyteCode: analyte.code,
    analyteName: analyte.name,
    resultType: analyte.resultType,
    unit: analyte.unit,
    instrument: parsed.data.instrument,
    controlName: parsed.data.controlName,
    lotNumber: parsed.data.lotNumber,
    observedValue,
    expectedValue,
    expectedLow,
    expectedHigh,
    status: passed ? 'passed' : 'failed',
    performedAt,
    validUntil,
    actionTaken: parsed.data.actionTaken,
    recordedBy: req.user.id
  });
  await item.populate('test', 'code name');
  await item.populate('recordedBy', 'name');
  await recordAuditEvent(req.user, {
    action: 'quality.recorded', entityType: 'quality', entityId: item.id, targetLabel: item.test.code,
    metadata: { code: item.analyteCode, version: item.testVersion, qualityStatus: item.status }
  });
  res.status(201).json({ item });
});

export default router;
