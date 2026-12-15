import { Router } from 'express';
import { z } from 'zod';
import Test from '../../models/Test.js';
import { allowRoles } from '../../middleware/auth.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { demoScopeFor, isDemoUser } from '../../config/demo.js';

const router = Router();

const referenceRangeSchema = z.object({
  sex: z.enum(['any', 'female', 'male']).default('any'),
  ageMinDays: z.number().min(0).nullable().optional(),
  ageMaxDays: z.number().min(0).nullable().optional(),
  low: z.number().nullable().optional(),
  high: z.number().nullable().optional(),
  criticalLow: z.number().nullable().optional(),
  criticalHigh: z.number().nullable().optional(),
  text: z.string().trim().max(200).optional().default(''),
  effectiveFrom: z.iso.date().nullable().optional(),
  effectiveTo: z.iso.date().nullable().optional()
}).superRefine((range, context) => {
  if (range.low != null && range.high != null && range.low > range.high) {
    context.addIssue({ code: 'custom', path: ['high'], message: 'Upper reference limit must be greater than the lower limit.' });
  }
  if (range.criticalLow != null && range.low != null && range.criticalLow > range.low) {
    context.addIssue({ code: 'custom', path: ['criticalLow'], message: 'Critical low must not exceed the reference low.' });
  }
  if (range.criticalHigh != null && range.high != null && range.criticalHigh < range.high) {
    context.addIssue({ code: 'custom', path: ['criticalHigh'], message: 'Critical high must not be below the reference high.' });
  }
  if (range.ageMinDays != null && range.ageMaxDays != null && range.ageMinDays > range.ageMaxDays) {
    context.addIssue({ code: 'custom', path: ['ageMaxDays'], message: 'Maximum age must be greater than minimum age.' });
  }
  if (range.effectiveFrom && range.effectiveTo && range.effectiveFrom > range.effectiveTo) {
    context.addIssue({ code: 'custom', path: ['effectiveTo'], message: 'End date must be on or after the start date.' });
  }
});

const analyteSchema = z.object({
  _id: z.string().optional(),
  code: z.string().trim().max(30).optional().default(''),
  name: z.string().trim().min(1).max(120),
  resultType: z.enum(['numeric', 'text', 'qualitative']).default('numeric'),
  unit: z.string().trim().max(40).optional().default(''),
  precision: z.number().int().min(0).max(6).default(2),
  options: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  referenceRanges: z.array(referenceRangeSchema).max(50).default([]),
  qualityControlRequired: z.boolean().optional().default(false),
  qualityValidityHours: z.coerce.number().int().min(1).max(168).default(24),
  required: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0)
}).superRefine((analyte, context) => {
  if (analyte.resultType === 'qualitative' && analyte.options.length === 0) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Add at least one allowed result for a qualitative parameter.' });
  }
});

const testSchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(160),
  department: z.string().trim().min(1).max(100),
  sampleType: z.string().trim().min(1).max(100),
  container: z.string().trim().max(100).optional().default(''),
  minimumVolume: z.string().trim().max(50).optional().default(''),
  collectionInstructions: z.string().trim().max(500).optional().default(''),
  patientPreparation: z.string().trim().max(500).optional().default(''),
  method: z.string().trim().max(120).optional().default(''),
  turnaroundHours: z.coerce.number().min(0).max(8760).default(24),
  price: z.coerce.number().min(0).max(10000000).refine(value =>
    Math.abs(value * 100 - Math.round(value * 100)) < 0.000001,
    'Use no more than two decimal places.'
  ),
  analytes: z.array(analyteSchema).max(40).default([]),
  isActive: z.boolean().optional()
}).superRefine((test, context) => {
  const codes = test.analytes.map(analyte => analyte.code.toUpperCase()).filter(Boolean);
  const duplicateCodes = codes.filter((code, index) => codes.indexOf(code) !== index);
  if (duplicateCodes.length) context.addIssue({ code: 'custom', path: ['analytes'], message: 'Parameter codes must be unique within a test.' });
});

function validationResponse(res, error) {
  return res.status(400).json({
    message: 'Check the test details and try again.',
    errors: error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message }))
  });
}

router.get('/', async (req, res) => {
  const filter = { ...demoScopeFor(req.user), ...(req.query.includeInactive === 'true' ? {} : { isActive: true }) };
  const items = await Test.find(filter).sort({ department: 1, name: 1 });
  res.json({ items });
});

router.post('/', allowRoles('owner', 'admin'), async (req, res) => {
  const parsed = testSchema.safeParse(req.body);
  if (!parsed.success) return validationResponse(res, parsed.error);
  try {
    const item = await runAuditedMutation(req.user, async session => {
      const [created] = await Test.create([{
        ...parsed.data, isDemo: isDemoUser(req.user), createdBy: req.user.id, updatedBy: req.user.id
      }], { session });
      return {
        result: created,
        event: {
          action: 'test.created', entityType: 'test', entityId: created.id, targetLabel: created.code,
          metadata: { code: created.code, version: created.version }
        }
      };
    });
    return res.status(201).json({ item });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That test code is already in use.' });
    throw error;
  }
});

router.patch('/:id', allowRoles('owner', 'admin'), async (req, res) => {
  const parsed = testSchema.safeParse(req.body);
  if (!parsed.success) return validationResponse(res, parsed.error);
  try {
    const item = await runAuditedMutation(req.user, async session => {
      const updated = await Test.findOneAndUpdate({ _id: req.params.id, ...demoScopeFor(req.user) }, {
        $set: { ...parsed.data, updatedBy: req.user.id },
        $inc: { version: 1 }
      }, { new: true, runValidators: true, session });
      if (!updated) return { result: null };
      return {
        result: updated,
        event: {
          action: 'test.updated', entityType: 'test', entityId: updated.id, targetLabel: updated.code,
          metadata: { code: updated.code, version: updated.version }
        }
      };
    });
    if (!item) return res.status(404).json({ message: 'Test not found.' });
    return res.json({ item });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That test code is already in use.' });
    throw error;
  }
});

export default router;
