import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import Patient from '../../models/Patient.js';
import { allowRoles } from '../../middleware/auth.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor, isDemoUser } from '../../config/demo.js';

const router = Router();
const patientSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  dateOfBirth: z.union([z.iso.date(), z.literal('')]).optional(),
  sex: z.enum(['female', 'male', 'other', 'unspecified']).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.union([z.email(), z.literal('')]).optional(),
  address: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional()
});

router.get('/', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const q = String(req.query.q || '').trim().slice(0, 100);
  const search = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = { branchId: branchIdFor(req.user), ...demoScopeFor(req.user), ...(q ? {
    $or: [
      { patientCode: { $regex: search, $options: 'i' } },
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } }
    ]
  } : {}) };
  const [items, total] = await Promise.all([
    Patient.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Patient.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

router.post('/', allowRoles('owner', 'admin', 'receptionist'), async (req, res) => {
  const parsed = patientSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Check the patient details and try again.' });
  const data = parsed.data;
  const patient = await runAuditedMutation(req.user, async session => {
    const [created] = await Patient.create([{
      ...data,
      branchId: branchIdFor(req.user),
      isDemo: isDemoUser(req.user),
      dateOfBirth: data.dateOfBirth || undefined,
      patientCode: `PT-${new Date().getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`,
      createdBy: req.user.id
    }], { session });
    return {
      result: created,
      event: { action: 'patient.created', entityType: 'patient', entityId: created.id, targetLabel: created.patientCode }
    };
  });
  res.status(201).json({ item: patient });
});

export default router;
