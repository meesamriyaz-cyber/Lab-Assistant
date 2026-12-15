import { Router } from 'express';
import { z } from 'zod';
import LabOrder from '../../models/LabOrder.js';
import Patient from '../../models/Patient.js';
import Test from '../../models/Test.js';
import { allowRoles } from '../../middleware/auth.js';
import { nextOrderNumber } from './numbering.js';
import { snapshotTest } from './snapshots.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor, isDemoUser } from '../../config/demo.js';

const router = Router();
const createSchema = z.object({
  patientId: z.string().min(1),
  testIds: z.array(z.string().min(1)).min(1).max(30),
  notes: z.string().trim().max(1000).optional()
});
const statusSchema = z.object({
  status: z.enum(['collected', 'processing', 'cancelled'])
});
const specimenSchema = z.object({
  status: z.enum(['collected', 'received', 'rejected']),
  note: z.string().trim().max(500).optional().default('')
});

router.get('/', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter = { branchId: branchIdFor(req.user), ...demoScopeFor(req.user) };
  const [items, total] = await Promise.all([
    LabOrder.find(filter).populate('patient', 'patientCode firstName lastName phone')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    LabOrder.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

router.post('/', allowRoles('owner', 'admin', 'receptionist', 'doctor'), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Select a patient and at least one test.' });
  const [patient, tests] = await Promise.all([
    Patient.findOne({ _id: parsed.data.patientId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) }),
    Test.find({ _id: { $in: parsed.data.testIds }, isActive: true, ...demoScopeFor(req.user) })
  ]);
  if (!patient) return res.status(404).json({ message: 'Patient not found.' });
  if (tests.length !== new Set(parsed.data.testIds).size) {
    return res.status(400).json({ message: 'One or more selected tests are unavailable.' });
  }
  const testById = new Map(tests.map(test => [test.id, test]));
  const orderedTests = parsed.data.testIds.map(id => testById.get(id));
  const unconfigured = orderedTests.filter(test => !test.analytes?.length);
  if (unconfigured.length) {
    return res.status(409).json({
      message: `Configure reportable parameters before ordering: ${unconfigured.map(test => test.code).join(', ')}.`
    });
  }
  const createdAt = new Date();
  const items = orderedTests.map(test => snapshotTest(test, patient, createdAt));
  const totalAmount = Math.round(items.reduce((sum, item) => sum + item.price, 0) * 100) / 100;
  const branchId = branchIdFor(req.user);
  const orderNumber = await nextOrderNumber(undefined, branchId, createdAt);
  items.forEach((item, index) => { item.barcode = `${orderNumber}-${String(index + 1).padStart(2, '0')}`; });
  const order = await runAuditedMutation(req.user, async session => {
    const [created] = await LabOrder.create([{
      branchId,
      isDemo: isDemoUser(req.user),
      orderNumber,
      patient: patient.id,
      patientSnapshot: {
        patientCode: patient.patientCode,
        firstName: patient.firstName,
        lastName: patient.lastName,
        dateOfBirth: patient.dateOfBirth || null,
        sex: patient.sex || 'unspecified',
        phone: patient.phone || ''
      },
      items,
      totalAmount: items.reduce((sum, item) => sum + item.price, 0),
      billing: {
        invoiceNumber: `INV-${orderNumber}`,
        status: totalAmount === 0 ? 'paid' : 'unpaid',
        issuedAt: createdAt,
        lines: items.map(item => ({ code: item.code, name: item.name, amount: item.price })),
        totalAmount,
        paidAmount: 0,
        refundedAmount: 0,
        balanceDue: totalAmount
      },
      paymentStatus: totalAmount === 0 ? 'paid' : 'unpaid',
      notes: parsed.data.notes,
      createdBy: req.user.id
    }], { session });
    return {
      result: created,
      event: {
        action: 'order.created', entityType: 'order', entityId: created.id, targetLabel: created.orderNumber,
        metadata: { orderNumber: created.orderNumber, testCount: created.items.length, invoiceNumber: created.billing.invoiceNumber }
      }
    };
  });
  await order.populate('patient', 'patientCode firstName lastName phone');
  res.status(201).json({ item: order });
});

router.patch('/:id/status', allowRoles('owner', 'admin', 'receptionist', 'lab_technician', 'doctor'), async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid order status.' });
  const order = await LabOrder.findOne({ _id: req.params.id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!order) return res.status(404).json({ message: 'Order not found.' });

  const allowedNext = {
    registered: ['collected', 'cancelled'],
    collected: ['processing', 'cancelled'],
    processing: [],
    awaiting_review: [],
    completed: [],
    cancelled: []
  };
  if (parsed.data.status !== order.status && !allowedNext[order.status].includes(parsed.data.status)) {
    return res.status(409).json({ message: `Cannot move an order from ${order.status} to ${parsed.data.status}.` });
  }
  const fromStatus = order.status;
  if (parsed.data.status === 'cancelled' && order.items.some(item => item.analytes.some(analyte => analyte.value))) {
    return res.status(409).json({ message: 'An order with entered results cannot be cancelled. Use the correction workflow.' });
  }
  if (parsed.data.status === 'cancelled' && (order.billing?.paidAmount || 0) > (order.billing?.refundedAmount || 0)) {
    return res.status(409).json({ message: 'Record a refund or receipt reversal before cancelling an order with collected payment.' });
  }
  if (parsed.data.status === 'cancelled') {
    const filter = { _id: order._id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: order.status, __v: order.__v };
    const set = { status: 'cancelled' };
    if (order.billing) {
      filter['billing.balanceDue'] = order.billing.balanceDue;
      filter['billing.paidAmount'] = order.billing.paidAmount;
      filter['billing.refundedAmount'] = order.billing.refundedAmount;
      set['billing.status'] = 'void';
      set['billing.balanceDue'] = 0;
    }
    const updated = await runAuditedMutation(req.user, async session => {
      const item = await LabOrder.findOneAndUpdate(filter, { $set: set, $inc: { __v: 1 } }, { new: true, session });
      if (!item) return { result: null };
      return {
        result: item,
        event: {
          action: 'order.status_changed', entityType: 'order', entityId: item.id, targetLabel: item.orderNumber,
          metadata: { orderNumber: item.orderNumber, fromStatus, toStatus: 'cancelled' }
        }
      };
    });
    if (!updated) return res.status(409).json({ message: 'The order or invoice changed. Reload it before cancelling.' });
    await updated.populate('patient', 'patientCode firstName lastName phone');
    return res.json({ item: updated });
  }
  if (parsed.data.status === 'collected') {
    for (const item of order.items) {
      if (item.specimenStatus !== 'collected') {
        item.specimenStatus = 'collected';
        item.specimenStatusChangedAt = new Date();
        item.specimenStatusChangedBy = req.user.id;
        item.specimenEvents.push({ status: 'collected', changedBy: req.user.id });
      }
    }
  }
  if (parsed.data.status === 'processing') {
    const rejected = order.items.filter(item => item.specimenStatus === 'rejected');
    if (rejected.length) return res.status(409).json({ message: 'Rejected specimens must be recollected before processing.' });
    for (const item of order.items) {
      if (item.specimenStatus === 'collected') {
        item.specimenStatus = 'received';
        item.specimenStatusChangedAt = new Date();
        item.specimenStatusChangedBy = req.user.id;
        item.specimenEvents.push({ status: 'received', changedBy: req.user.id });
      }
    }
  }
  order.status = parsed.data.status;
  const updated = await runAuditedMutation(req.user, async session => {
    const item = await LabOrder.findOneAndUpdate({
      _id: order._id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: fromStatus, __v: order.__v
    }, {
      $set: { status: order.status, items: order.items.map(entry => entry.toObject({ depopulate: true })) },
      $inc: { __v: 1 }
    }, { new: true, runValidators: true, session });
    if (!item) return { result: null };
    return {
      result: item,
      event: {
        action: 'order.status_changed', entityType: 'order', entityId: item.id, targetLabel: item.orderNumber,
        metadata: { orderNumber: item.orderNumber, fromStatus, toStatus: item.status }
      }
    };
  });
  if (!updated) return res.status(409).json({ message: 'The order changed while its status was being updated. Reload and try again.' });
  await updated.populate('patient', 'patientCode firstName lastName phone');
  res.json({ item: updated });
});

router.patch('/:id/items/:itemId/specimen', allowRoles('owner', 'admin', 'receptionist', 'lab_technician'), async (req, res) => {
  const parsed = specimenSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid specimen status.' });
  if (parsed.data.status === 'rejected' && !parsed.data.note) {
    return res.status(400).json({ message: 'Enter a rejection reason.' });
  }
  const order = await LabOrder.findOne({ _id: req.params.id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (['completed', 'cancelled'].includes(order.status)) return res.status(409).json({ message: 'This order is locked.' });
  const item = order.items.id(req.params.itemId);
  if (!item) return res.status(404).json({ message: 'Order test not found.' });
  const allowed = {
    pending: ['collected', 'rejected'],
    collected: ['received', 'rejected'],
    received: [],
    rejected: ['collected']
  };
  const nextStatus = parsed.data.status;
  if (!allowed[item.specimenStatus]?.includes(nextStatus)) {
    return res.status(409).json({ message: `Cannot move a specimen from ${item.specimenStatus} to ${nextStatus}.` });
  }
  const fromSpecimenStatus = item.specimenStatus;
  const fromOrderStatus = order.status;
  const eventStatus = item.specimenStatus === 'rejected' && nextStatus === 'collected' ? 'recollected' : nextStatus;
  item.specimenStatus = nextStatus;
  item.specimenStatusChangedAt = new Date();
  item.specimenStatusChangedBy = req.user.id;
  item.specimenNote = parsed.data.note;
  item.specimenEvents.push({ status: eventStatus, note: parsed.data.note, changedBy: req.user.id });
  if (nextStatus === 'received') order.status = 'processing';
  else if (['registered', 'collected'].includes(order.status)) order.status = 'collected';
  const updated = await runAuditedMutation(req.user, async session => {
    const saved = await LabOrder.findOneAndUpdate({
      _id: order._id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: fromOrderStatus, __v: order.__v
    }, {
      $set: { status: order.status, items: order.items.map(entry => entry.toObject({ depopulate: true })) },
      $inc: { __v: 1 }
    }, { new: true, runValidators: true, session });
    if (!saved) return { result: null };
    return {
      result: saved,
      event: {
        action: 'specimen.status_changed', entityType: 'specimen', entityId: item.id, targetLabel: order.orderNumber,
        metadata: { orderNumber: order.orderNumber, fromStatus: fromSpecimenStatus, specimenStatus: eventStatus }
      }
    };
  });
  if (!updated) return res.status(409).json({ message: 'The order changed while the specimen was being updated. Reload and try again.' });
  await updated.populate('patient', 'patientCode firstName lastName phone');
  res.json({ item: updated });
});

export default router;
