import { Router } from 'express';
import { z } from 'zod';
import Test from '../../models/Test.js';
import { allowRoles } from '../../middleware/auth.js';

const router = Router();
const testSchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(160),
  department: z.string().trim().min(1).max(100),
  sampleType: z.string().trim().min(1).max(100),
  turnaroundHours: z.coerce.number().min(0).max(8760).default(24),
  price: z.coerce.number().min(0),
  isActive: z.boolean().optional()
});

router.get('/', async (req, res) => {
  const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
  const items = await Test.find(filter).sort({ department: 1, name: 1 });
  res.json({ items });
});

router.post('/', allowRoles('owner', 'admin'), async (req, res) => {
  const parsed = testSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Check the test details and try again.' });
  const item = await Test.create(parsed.data);
  res.status(201).json({ item });
});

export default router;
