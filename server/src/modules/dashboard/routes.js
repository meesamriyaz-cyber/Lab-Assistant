import { Router } from 'express';
import Patient from '../../models/Patient.js';
import Test from '../../models/Test.js';
import LabOrder from '../../models/LabOrder.js';

const router = Router();

router.get('/summary', async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [patients, tests, activeOrders, todayOrders, recentOrders] = await Promise.all([
    Patient.countDocuments(),
    Test.countDocuments({ isActive: true }),
    LabOrder.countDocuments({ status: { $in: ['registered', 'collected', 'processing', 'awaiting_review'] } }),
    LabOrder.countDocuments({ createdAt: { $gte: today } }),
    LabOrder.find().populate('patient', 'firstName lastName patientCode')
      .sort({ createdAt: -1 }).limit(6).select('orderNumber status totalAmount createdAt patient')
  ]);
  res.json({ patients, tests, activeOrders, todayOrders, recentOrders });
});

export default router;
