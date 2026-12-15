import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../../models/User.js';
import { allowRoles } from '../../middleware/auth.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor, isDemoUser } from '../../config/demo.js';

const router = Router();
const roles = ['owner', 'admin', 'receptionist', 'lab_technician', 'doctor', 'cashier'];
const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().transform(value => value.toLowerCase()),
  password: z.string().min(12).max(200),
  role: z.enum(roles).default('receptionist')
});

router.use(allowRoles('owner', 'admin'));

router.get('/', async (req, res) => {
  const items = await User.find({ branchId: branchIdFor(req.user), ...demoScopeFor(req.user) }).select('name email role branchId isDemo isActive createdAt').sort({ createdAt: -1 });
  res.json({ items });
});

router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Check the staff details. Passwords must be at least 12 characters.' });
  if (parsed.data.role === 'owner' && req.user.role !== 'owner') {
    return res.status(403).json({ message: 'Only an owner can create another owner account.' });
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const item = await runAuditedMutation(req.user, async session => {
    const [created] = await User.create([{
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      branchId: branchIdFor(req.user),
      isDemo: isDemoUser(req.user),
      passwordHash
    }], { session });
    return {
      result: created,
      event: {
        action: 'staff.created', entityType: 'staff', entityId: created.id,
        metadata: { role: created.role, isActive: created.isActive }
      }
    };
  });
  res.status(201).json({ item: { id: item.id, name: item.name, email: item.email, role: item.role, branchId: item.branchId, isActive: item.isActive, createdAt: item.createdAt } });
});

router.patch('/:id/status', async (req, res) => {
  const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose whether this staff account should be active.' });
  const item = await User.findOne({ _id: req.params.id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!item) return res.status(404).json({ message: 'Staff account not found.' });
  if (String(item.id) === String(req.user.id) && !parsed.data.isActive) {
    return res.status(409).json({ message: 'You cannot deactivate your own account.' });
  }
  if (item.role === 'owner' && req.user.role !== 'owner') {
    return res.status(403).json({ message: 'Only an owner can change an owner account.' });
  }
  if (item.role === 'owner' && item.isActive && !parsed.data.isActive) {
    const activeOwners = await User.countDocuments({ branchId: branchIdFor(req.user), ...demoScopeFor(req.user), role: 'owner', isActive: true });
    if (activeOwners <= 1) return res.status(409).json({ message: 'The centre must keep at least one active owner account.' });
  }
  const updated = await runAuditedMutation(req.user, async session => {
    const saved = await User.findOneAndUpdate({
      _id: item._id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), isActive: item.isActive
    }, { $set: { isActive: parsed.data.isActive } }, { new: true, runValidators: true, session });
    if (!saved) return { result: null };
    return {
      result: saved,
      event: {
        action: 'staff.status_changed', entityType: 'staff', entityId: saved.id,
        metadata: { role: saved.role, isActive: saved.isActive }
      }
    };
  });
  if (!updated) return res.status(409).json({ message: 'The staff account changed while its status was being updated. Reload and try again.' });
  res.json({ item: { id: updated.id, name: updated.name, email: updated.email, role: updated.role, branchId: updated.branchId, isActive: updated.isActive, createdAt: updated.createdAt } });
});

export default router;
