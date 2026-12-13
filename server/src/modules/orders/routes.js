import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import LabOrder from '../../models/LabOrder.js';
import Patient from '../../models/Patient.js';
import Test from '../../models/Test.js';
import { allowRoles } from '../../middleware/auth.js';

const router = Router();
const createSchema = z.object({
  patientId: z.string().min(1),
  testIds: z.array(z.string().min(1)).min(1).max(30),
  notes: z.string().trim().max(1000).optional()
});
const statusSchema = z.object({
  status: z.enum(['registered', 'collected', 'processing', 'completed', 'cancelled'])
});

router.get('/', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const [items, total] = await Promise.all([
    LabOrder.find().populate('patient', 'patientCode firstName lastName phone')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    LabOrder.countDocuments()
  ]);
  res.json({ items, page, limit, total });
});

router.post('/', allowRoles('owner', 'admin', 'receptionist', 'doctor'), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Select a patient and at least one test.' });
  const [patient, tests] = await Promise.all([
    Patient.findById(parsed.data.patientId),
    Test.find({ _id: { $in: parsed.data.testIds }, isActive: true })
  ]);
  if (!patient) return res.status(404).json({ message: 'Patient not found.' });
  if (tests.length !== new Set(parsed.data.testIds).size) {
    return res.status(400).json({ message: 'One or more selected tests are unavailable.' });
  }
  const items = tests.map(test => ({ test: test.id, code: test.code, name: test.name, price: test.price }));
  const order = await LabOrder.create({
    orderNumber: `ORD-${new Date().getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`,
    patient: patient.id,
    items,
    totalAmount: items.reduce((sum, item) => sum + item.price, 0),
    notes: parsed.data.notes,
    createdBy: req.user.id
  });
  await order.populate('patient', 'patientCode firstName lastName phone');
  res.status(201).json({ item: order });
});

router.patch('/:id/status', allowRoles('owner', 'admin', 'receptionist', 'lab_technician', 'doctor'), async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid order status.' });
  const order = await LabOrder.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found.' });

  const allowedNext = {
    registered: ['collected', 'cancelled'],
    collected: ['processing', 'cancelled'],
    processing: ['completed', 'cancelled'],
    completed: [],
    cancelled: []
  };
  if (parsed.data.status !== order.status && !allowedNext[order.status].includes(parsed.data.status)) {
    return res.status(409).json({ message: `Cannot move an order from ${order.status} to ${parsed.data.status}.` });
  }
  order.status = parsed.data.status;
  await order.save();
  await order.populate('patient', 'patientCode firstName lastName phone');
  res.json({ item: order });
});

export default router;
