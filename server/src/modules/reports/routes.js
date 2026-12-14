import { Router } from 'express';
import LabOrder from '../../models/LabOrder.js';
import { allowRoles } from '../../middleware/auth.js';

const router = Router();

router.get('/:orderId', allowRoles('owner', 'admin', 'receptionist', 'lab_technician', 'doctor'), async (req, res) => {
  const item = await LabOrder.findById(req.params.orderId)
    .populate('finalizedBy', 'name role')
    .populate('patient', 'patientCode firstName lastName dateOfBirth sex phone');
  if (!item) return res.status(404).json({ message: 'Order not found.' });
  if (item.status !== 'completed' || !item.finalizedAt) {
    return res.status(409).json({ message: 'This report has not been finalized.' });
  }
  res.json({ item });
});

export default router;
