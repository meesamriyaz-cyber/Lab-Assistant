import { Router } from 'express';
import { z } from 'zod';
import QualityControl from '../../models/QualityControl.js';
import QualityRecord from '../../models/QualityRecord.js';
import Test from '../../models/Test.js';
import { allowRoles } from '../../middleware/auth.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor, isDemoUser } from '../../config/demo.js';

const router = Router();
const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const controlSchema = z.object({
  testId: objectId,
  analyteId: objectId,
  instrument: z.string().trim().max(120).optional().default(''),
  controlName: z.string().trim().min(1).max(120),
  lotNumber: z.string().trim().min(1).max(100),
  expectedValue: z.string().trim().max(500).optional().default(''),
  expectedLow: z.number().finite().nullable().optional(),
  expectedHigh: z.number().finite().nullable().optional(),
  validityHours: z.number().int().min(1).max(168).default(24)
}).superRefine((control, context) => {
  if (control.expectedLow != null && control.expectedHigh != null && control.expectedLow > control.expectedHigh) {
    context.addIssue({ code: 'custom', path: ['expectedHigh'], message: 'Expected high must be greater than expected low.' });
  }
});
const observationSchema = z.object({
  controlId: objectId,
  observedValue: z.string().trim().min(1).max(500),
  performedAt: z.iso.datetime().optional(),
  actionTaken: z.string().trim().max(1000).optional().default('')
});
const controlReviewSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(1000).optional().default('')
}).superRefine((review, context) => {
  if (review.decision === 'rejected' && review.note.length < 3) {
    context.addIssue({ code: 'custom', path: ['note'], message: 'Explain why this control definition was rejected.' });
  }
});
const recordReviewSchema = z.object({
  decision: z.enum(['accepted', 'rejected']),
  note: z.string().trim().max(1000).optional().default('')
}).superRefine((review, context) => {
  if (review.decision === 'rejected' && review.note.length < 3) {
    context.addIssue({ code: 'custom', path: ['note'], message: 'Explain why this QC observation was rejected.' });
  }
});
const retirementSchema = z.object({ reason: z.string().trim().min(3).max(1000) });

const reviewerRoles = ['owner', 'admin', 'doctor'];
const populateControl = [
  { path: 'test', select: 'code name version' },
  { path: 'createdBy', select: 'name' },
  { path: 'approvedBy', select: 'name' },
  { path: 'retiredBy', select: 'name' }
];

router.get('/controls', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const filter = { branchId: branchIdFor(req.user), ...demoScopeFor(req.user) };
  if (req.query.testId) {
    if (!objectId.safeParse(req.query.testId).success) return res.status(400).json({ message: 'Test ID filter is invalid.' });
    filter.test = req.query.testId;
  }
  if (['pending_review', 'approved', 'rejected', 'retired'].includes(req.query.status)) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    QualityControl.find(filter).populate(populateControl).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit),
    QualityControl.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

router.post('/controls', allowRoles('owner', 'admin', 'lab_technician'), async (req, res) => {
  const parsed = controlSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Check the control material, test parameter, and expected limits.' });
  const test = await Test.findOne({ _id: parsed.data.testId, ...demoScopeFor(req.user) });
  if (!test?.isActive) return res.status(404).json({ message: 'Active test not found.' });
  const analyte = test.analytes.id(parsed.data.analyteId);
  if (!analyte) return res.status(404).json({ message: 'Test parameter not found.' });

  const expectedLow = parsed.data.expectedLow ?? null;
  const expectedHigh = parsed.data.expectedHigh ?? null;
  const expectedValue = parsed.data.expectedValue;
  if (analyte.resultType === 'numeric') {
    if (expectedLow == null || expectedHigh == null) {
      return res.status(400).json({ message: 'Numeric controls need both approved expected limits.' });
    }
  } else {
    if (!expectedValue) return res.status(400).json({ message: 'Enter the approved expected control result.' });
    if (analyte.resultType === 'qualitative' && !analyte.options.includes(expectedValue)) {
      return res.status(400).json({ message: 'The expected control result must be one of the configured options.' });
    }
  }

  const branchId = branchIdFor(req.user);
  const scope = {
    branchId,
    isDemo: isDemoUser(req.user),
    test: test._id,
    testVersion: test.version,
    analyteDefinitionId: analyte._id,
    controlName: parsed.data.controlName,
    lotNumber: parsed.data.lotNumber,
    instrument: parsed.data.instrument
  };
  const existing = await QualityControl.findOne({ ...scope, ...demoScopeFor(req.user), status: { $in: ['pending_review', 'approved'] } });
  if (existing) return res.status(409).json({ message: 'An active control definition already exists for this material and lot. Retire it before adding a replacement.' });
  const latest = await QualityControl.findOne({ ...scope, ...demoScopeFor(req.user) }).sort({ version: -1 }).select('version');

  let item;
  try {
    item = await runAuditedMutation(req.user, async session => {
      const [created] = await QualityControl.create([{
        ...scope,
        analyteCode: analyte.code,
        analyteName: analyte.name,
        resultType: analyte.resultType,
        unit: analyte.unit,
        options: analyte.options,
        expectedValue: analyte.resultType === 'numeric' ? '' : expectedValue,
        expectedLow: analyte.resultType === 'numeric' ? expectedLow : null,
        expectedHigh: analyte.resultType === 'numeric' ? expectedHigh : null,
        validityHours: parsed.data.validityHours,
        version: (latest?.version || 0) + 1,
        status: 'pending_review',
        createdBy: req.user.id
      }], { session });
      return {
        result: created,
        event: {
          action: 'quality.control_created', entityType: 'quality', entityId: created.id, targetLabel: created.controlName,
          metadata: { code: created.analyteCode, version: created.version, qualityStatus: created.status }
        }
      };
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'A control definition with this lot was added at the same time. Reload the control list.' });
    throw error;
  }
  await item.populate(populateControl);
  res.status(201).json({ item });
});

router.patch('/controls/:controlId/review', allowRoles(...reviewerRoles), async (req, res) => {
  if (!objectId.safeParse(req.params.controlId).success) return res.status(400).json({ message: 'Control definition ID is invalid.' });
  const parsed = controlReviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a review decision and add a reason when rejecting a control definition.' });
  const item = await QualityControl.findOne({ _id: req.params.controlId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!item) return res.status(404).json({ message: 'Control definition not found.' });
  if (item.status !== 'pending_review') return res.status(409).json({ message: 'Only pending control definitions can be reviewed.' });
  if (String(item.createdBy) === String(req.user.id)) return res.status(403).json({ message: 'A different staff member must review this control definition.' });

  const status = parsed.data.decision;
  const reviewedAt = new Date();
  const updated = await runAuditedMutation(req.user, async session => {
    const reviewed = await QualityControl.findOneAndUpdate(
      { _id: item._id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: 'pending_review', createdBy: { $ne: req.user.id } },
      {
        $set: {
          status,
          reviewNote: parsed.data.note,
          approvedBy: status === 'approved' ? req.user.id : null,
          approvedAt: status === 'approved' ? reviewedAt : null
        }
      },
      { new: true, runValidators: true, session }
    );
    if (!reviewed) return { result: null };
    return {
      result: reviewed,
      event: {
        action: status === 'approved' ? 'quality.control_approved' : 'quality.control_rejected',
        entityType: 'quality', entityId: reviewed.id, targetLabel: reviewed.controlName,
        metadata: { code: reviewed.analyteCode, version: reviewed.version, qualityStatus: status, decision: status }
      }
    };
  });
  if (!updated) return res.status(409).json({ message: 'The control definition changed while it was being reviewed. Reload and try again.' });
  await updated.populate(populateControl);
  res.json({ item: updated });
});

router.post('/controls/:controlId/retire', allowRoles(...reviewerRoles), async (req, res) => {
  if (!objectId.safeParse(req.params.controlId).success) return res.status(400).json({ message: 'Control definition ID is invalid.' });
  const parsed = retirementSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter why this control lot is being retired.' });
  const item = await runAuditedMutation(req.user, async session => {
    const retired = await QualityControl.findOneAndUpdate(
      { _id: req.params.controlId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: 'approved' },
      { $set: { status: 'retired', retiredBy: req.user.id, retiredAt: new Date(), retirementReason: parsed.data.reason } },
      { new: true, runValidators: true, session }
    );
    if (!retired) return { result: null };
    return {
      result: retired,
      event: {
        action: 'quality.control_retired', entityType: 'quality', entityId: retired.id, targetLabel: retired.controlName,
        metadata: { code: retired.analyteCode, version: retired.version, qualityStatus: retired.status }
      }
    };
  });
  if (!item) return res.status(409).json({ message: 'Only an approved control definition can be retired.' });
  await item.populate(populateControl);
  res.json({ item });
});

router.get('/records', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter = { branchId: branchIdFor(req.user), ...demoScopeFor(req.user) };
  if (req.query.testId) {
    if (!objectId.safeParse(req.query.testId).success) return res.status(400).json({ message: 'Test ID filter is invalid.' });
    filter.test = req.query.testId;
  }
  if (['passed', 'failed'].includes(req.query.status)) filter.status = req.query.status;
  if (['pending', 'accepted', 'rejected'].includes(req.query.reviewStatus)) filter.reviewStatus = req.query.reviewStatus;
  const [items, total] = await Promise.all([
    QualityRecord.find(filter).populate('test', 'code name').populate('recordedBy', 'name').populate('reviewedBy', 'name')
      .populate('controlDefinition', 'controlName lotNumber version status').sort({ performedAt: -1 }).skip((page - 1) * limit).limit(limit),
    QualityRecord.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

router.post('/records', allowRoles('owner', 'admin', 'lab_technician'), async (req, res) => {
  const parsed = observationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Check the control observation.' });
  const branchId = branchIdFor(req.user);
  const control = await QualityControl.findOne({ _id: parsed.data.controlId, branchId, ...demoScopeFor(req.user), status: 'approved' });
  if (!control) return res.status(404).json({ message: 'Approved control definition not found.' });
  const performedAt = parsed.data.performedAt ? new Date(parsed.data.performedAt) : new Date();
  const now = new Date();
  if (!Number.isFinite(performedAt.getTime()) || performedAt > now || performedAt < control.approvedAt) {
    return res.status(400).json({ message: 'The QC time must be valid, after approval, and cannot be in the future.' });
  }

  const observedValue = parsed.data.observedValue;
  let passed;
  if (control.resultType === 'numeric') {
    const observed = Number(observedValue);
    if (!Number.isFinite(observed) || control.expectedLow == null || control.expectedHigh == null) {
      return res.status(400).json({ message: 'Numeric control observations need a number and approved numeric limits.' });
    }
    passed = observed >= control.expectedLow && observed <= control.expectedHigh;
  } else {
    if (control.resultType === 'qualitative' && !control.options.includes(observedValue)) {
      return res.status(400).json({ message: 'Choose one of the configured qualitative control results.' });
    }
    passed = observedValue === control.expectedValue;
  }
  if (!passed && !parsed.data.actionTaken) {
    return res.status(400).json({ message: 'Record the corrective action for an out-of-range control.' });
  }
  const test = await Test.findOne({ _id: control.test, ...demoScopeFor(req.user) });
  const analyte = test?.analytes.id(control.analyteDefinitionId);
  const validityHours = Math.min(control.validityHours, analyte?.qualityValidityHours || control.validityHours);
  const validUntil = new Date(performedAt.getTime() + validityHours * 60 * 60 * 1000);
  const item = await runAuditedMutation(req.user, async session => {
    const [created] = await QualityRecord.create([{
      branchId,
      isDemo: isDemoUser(req.user),
      controlDefinition: control._id,
      controlDefinitionVersion: control.version,
      test: control.test,
      testVersion: control.testVersion,
      analyteDefinitionId: control.analyteDefinitionId,
      analyteCode: control.analyteCode,
      analyteName: control.analyteName,
      resultType: control.resultType,
      unit: control.unit,
      instrument: control.instrument,
      controlName: control.controlName,
      lotNumber: control.lotNumber,
      observedValue,
      expectedValue: control.expectedValue,
      expectedLow: control.expectedLow,
      expectedHigh: control.expectedHigh,
      status: passed ? 'passed' : 'failed',
      reviewStatus: 'pending',
      performedAt,
      validUntil,
      actionTaken: parsed.data.actionTaken,
      recordedBy: req.user.id
    }], { session });
    return {
      result: created,
      event: {
        action: 'quality.recorded', entityType: 'quality', entityId: created.id, targetLabel: control.analyteCode,
        metadata: { code: created.analyteCode, version: created.testVersion, qualityStatus: created.status }
      }
    };
  });
  await item.populate('test', 'code name');
  await item.populate('recordedBy', 'name');
  await item.populate('controlDefinition', 'controlName lotNumber version status');
  res.status(201).json({ item });
});

router.patch('/records/:recordId/review', allowRoles(...reviewerRoles), async (req, res) => {
  if (!objectId.safeParse(req.params.recordId).success) return res.status(400).json({ message: 'QC observation ID is invalid.' });
  const parsed = recordReviewSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a review decision and add a reason when rejecting a QC observation.' });
  const filter = { _id: req.params.recordId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), reviewStatus: 'pending', recordedBy: { $ne: req.user.id } };
  const reviewedAt = new Date();
  const item = await runAuditedMutation(req.user, async session => {
    const reviewed = await QualityRecord.findOneAndUpdate(filter, {
      $set: {
        reviewStatus: parsed.data.decision,
        reviewNote: parsed.data.note,
        reviewedBy: req.user.id,
        reviewedAt
      }
    }, { new: true, runValidators: true, session });
    if (!reviewed) return { result: null };
    return {
      result: reviewed,
      event: {
        action: 'quality.reviewed', entityType: 'quality', entityId: reviewed.id, targetLabel: reviewed.controlName,
        metadata: { code: reviewed.analyteCode, qualityStatus: reviewed.status, decision: parsed.data.decision }
      }
    };
  });
  if (!item) return res.status(409).json({ message: 'This QC record is missing, already reviewed, or was recorded by the reviewer.' });
  await item.populate([
    { path: 'test', select: 'code name' },
    { path: 'recordedBy', select: 'name' },
    { path: 'reviewedBy', select: 'name' },
    { path: 'controlDefinition', select: 'controlName lotNumber version status' }
  ]);
  res.json({ item });
});

export default router;
