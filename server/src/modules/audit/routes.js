import { Router } from 'express';
import { z } from 'zod';
import AuditEvent from '../../models/AuditEvent.js';
import { allowRoles } from '../../middleware/auth.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor } from '../../config/demo.js';

const router = Router();
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  action: z.enum([
    'auth.login', 'patient.created', 'test.created', 'test.updated', 'order.created', 'order.status_changed',
    'specimen.status_changed', 'results.saved', 'critical_result.communicated', 'report.released',
    'report.corrected', 'payment.recorded', 'refund.recorded', 'payment.reversed', 'quality.recorded',
    'quality.control_created', 'quality.control_approved', 'quality.control_rejected', 'quality.control_retired', 'quality.reviewed',
    'staff.created', 'staff.status_changed'
  ]).optional(),
  entityType: z.enum(['patient', 'test', 'order', 'specimen', 'result', 'report', 'invoice', 'quality', 'staff']).optional(),
  actorId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  q: z.string().trim().max(120).optional()
}).superRefine((query, context) => {
  if (query.from && query.to && new Date(query.from) > new Date(query.to)) {
    context.addIssue({ code: 'custom', path: ['to'], message: 'The end time must not precede the start time.' });
  }
});

router.get('/', allowRoles('owner', 'admin'), async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ message: 'Check the audit filters and try again.' });
  const { page, limit, action, entityType, actorId, from, to, q } = parsed.data;
  const filter = { branchId: branchIdFor(req.user), ...demoScopeFor(req.user) };
  if (action) filter.action = action;
  if (entityType) filter.entityType = entityType;
  if (actorId) filter.actor = actorId;
  if (from || to) {
    filter.occurredAt = {};
    if (from) filter.occurredAt.$gte = new Date(from);
    if (to) filter.occurredAt.$lte = new Date(to);
  }
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { action: { $regex: escaped, $options: 'i' } },
      { entityId: { $regex: escaped, $options: 'i' } },
      { targetLabel: { $regex: escaped, $options: 'i' } }
    ];
  }
  const [items, total] = await Promise.all([
    AuditEvent.find(filter).populate('actor', 'name role').sort({ occurredAt: -1 }).skip((page - 1) * limit).limit(limit),
    AuditEvent.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

export default router;
