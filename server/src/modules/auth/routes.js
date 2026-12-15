import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../../models/User.js';
import { authenticate } from '../../middleware/auth.js';
import { recordAuditEvent } from '../audit/events.js';
import { branchIdFor } from '../../config/branch.js';

const router = Router();
const loginSchema = z.object({
  email: z.email().transform(value => value.toLowerCase()),
  password: z.string().min(1).max(200)
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter a valid email and password.' });

  const user = await User.findOne({ email: parsed.data.email }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  });
  await recordAuditEvent(user, { action: 'auth.login', entityType: 'staff', entityId: user.id });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, branchId: branchIdFor(user), isDemo: user.isDemo === true }
  });
});

router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

export default router;
