import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import LabOrder from '../../models/LabOrder.js';
import { allowRoles } from '../../middleware/auth.js';
import { nextReceiptNumber } from './numbering.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor } from '../../config/demo.js';

const router = Router();
const readRoles = ['owner', 'admin', 'receptionist', 'cashier'];
const manageRoles = ['owner', 'admin', 'cashier'];
const money = z.number().finite().positive().max(10000000).refine(value =>
  Math.abs(value * 100 - Math.round(value * 100)) < 0.000001,
  'Use no more than two decimal places.'
);
const paymentSchema = z.object({
  amount: money,
  method: z.enum(['cash', 'card', 'upi', 'bank_transfer', 'other']),
  reference: z.string().trim().max(120).optional().default(''),
  note: z.string().trim().max(500).optional().default('')
});
const refundSchema = z.object({
  paymentId: z.string().min(1),
  amount: money,
  method: z.enum(['cash', 'card', 'upi', 'bank_transfer', 'other']),
  reference: z.string().trim().max(120).optional().default(''),
  reason: z.string().trim().min(3).max(500)
});
const reversalSchema = z.object({
  paymentId: z.string().min(1),
  reason: z.string().trim().min(3).max(500)
});

const roundMoney = value => Math.round((value + Number.EPSILON) * 100) / 100;

function invoiceStatus(total, paid, refunded) {
  const due = roundMoney(total - paid + refunded);
  if (due <= 0) return 'paid';
  return paid - refunded > 0 ? 'partial' : 'unpaid';
}

function findOrderByInvoice(orderId, req) {
  if (!mongoose.isValidObjectId(orderId)) return Promise.resolve(null);
  return LabOrder.findOne({ _id: orderId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), 'billing.invoiceNumber': { $exists: true } });
}

router.get('/invoices', allowRoles(...readRoles), async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter = { branchId: branchIdFor(req.user), ...demoScopeFor(req.user), 'billing.invoiceNumber': { $exists: true } };
  if (['unpaid', 'partial', 'paid', 'void'].includes(req.query.status)) filter['billing.status'] = req.query.status;
  const [items, total] = await Promise.all([
    LabOrder.find(filter).sort({ 'billing.issuedAt': -1 }).skip((page - 1) * limit).limit(limit),
    LabOrder.countDocuments(filter)
  ]);
  await Promise.all(items.map(item => item.populate('billing.transactions.recordedBy', 'name')));
  res.json({ items, page, limit, total });
});

router.get('/invoices/:orderId', allowRoles(...readRoles), async (req, res) => {
  const item = await findOrderByInvoice(req.params.orderId, req);
  if (!item) return res.status(404).json({ message: 'Invoice not found.' });
  await item.populate('billing.transactions.recordedBy', 'name');
  res.json({ item });
});

router.post('/invoices/:orderId/payments', allowRoles(...manageRoles), async (req, res) => {
  const parsed = paymentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter a valid amount, payment method, and receipt details.' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const order = await findOrderByInvoice(req.params.orderId, req);
    if (!order) return res.status(404).json({ message: 'Invoice not found.' });
    if (order.status === 'cancelled' || order.billing.status === 'void') {
      return res.status(409).json({ message: 'A cancelled invoice cannot accept payment.' });
    }
    const balanceDue = order.billing.balanceDue;
    if (parsed.data.amount > balanceDue) return res.status(409).json({ message: 'Payment cannot exceed the current balance due.' });
    const now = new Date();
    const transaction = {
      _id: new mongoose.Types.ObjectId(),
      type: 'payment',
      receiptNumber: await nextReceiptNumber(order.branchId, now),
      amount: parsed.data.amount,
      method: parsed.data.method,
      reference: parsed.data.reference,
      note: parsed.data.note,
      recordedBy: req.user.id,
      recordedAt: now
    };
    const nextBalance = roundMoney(balanceDue - transaction.amount);
    const status = nextBalance === 0 ? 'paid' : 'partial';
    const item = await runAuditedMutation(req.user, async session => {
      const updated = await LabOrder.findOneAndUpdate({
        _id: order._id,
        branchId: order.branchId,
        ...demoScopeFor(req.user),
        status: { $ne: 'cancelled' },
        'billing.status': { $ne: 'void' },
        'billing.balanceDue': balanceDue,
        __v: order.__v
      }, {
        $inc: { 'billing.paidAmount': transaction.amount, 'billing.balanceDue': -transaction.amount, __v: 1 },
        $set: { 'billing.status': status, paymentStatus: status },
        $push: { 'billing.transactions': transaction }
      }, { new: true, runValidators: true, session });
      if (!updated) return { result: null };
      return {
        result: updated,
        event: {
          action: 'payment.recorded', entityType: 'invoice', entityId: order.id, targetLabel: order.billing.invoiceNumber,
          metadata: { invoiceNumber: order.billing.invoiceNumber, receiptNumber: transaction.receiptNumber, paymentMethod: transaction.method, amount: transaction.amount }
        }
      };
    });
    if (item) {
      await item.populate('billing.transactions.recordedBy', 'name');
      return res.status(201).json({ item, transaction: item.billing.transactions.id(transaction._id) });
    }
  }
  return res.status(409).json({ message: 'The invoice changed while recording payment. Reload it and try again.' });
});

router.post('/invoices/:orderId/refunds', allowRoles(...manageRoles), async (req, res) => {
  const parsed = refundSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter the payment receipt, refund amount, and reason.' });
  if (!mongoose.isValidObjectId(parsed.data.paymentId)) return res.status(400).json({ message: 'Choose a valid payment receipt.' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const order = await findOrderByInvoice(req.params.orderId, req);
    if (!order) return res.status(404).json({ message: 'Invoice not found.' });
    const original = order.billing.transactions.id(parsed.data.paymentId);
    if (!original || original.type !== 'payment') return res.status(404).json({ message: 'Payment receipt not found.' });
    const refundedAgainstReceipt = order.billing.transactions
      .filter(transaction => String(transaction.againstTransaction) === String(original.id) && ['refund', 'reversal'].includes(transaction.type))
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const refundable = roundMoney(original.amount - refundedAgainstReceipt);
    if (parsed.data.amount > refundable) return res.status(409).json({ message: 'Refund cannot exceed the unrefunded amount on this receipt.' });
    const balanceDue = order.billing.balanceDue;
    const refundedAmount = order.billing.refundedAmount;
    const now = new Date();
    const transaction = {
      _id: new mongoose.Types.ObjectId(),
      type: 'refund',
      receiptNumber: await nextReceiptNumber(order.branchId, now),
      amount: parsed.data.amount,
      method: parsed.data.method,
      reference: parsed.data.reference,
      note: parsed.data.reason,
      againstTransaction: original._id,
      recordedBy: req.user.id,
      recordedAt: now
    };
    const nextRefunded = roundMoney(refundedAmount + transaction.amount);
    const nextBalance = roundMoney(balanceDue + transaction.amount);
    const status = invoiceStatus(order.billing.totalAmount, order.billing.paidAmount, nextRefunded);
    const item = await runAuditedMutation(req.user, async session => {
      const updated = await LabOrder.findOneAndUpdate({
        _id: order._id,
        branchId: order.branchId,
        ...demoScopeFor(req.user),
        'billing.balanceDue': balanceDue,
        'billing.refundedAmount': refundedAmount,
        __v: order.__v
      }, {
        $inc: { 'billing.refundedAmount': transaction.amount, 'billing.balanceDue': transaction.amount, __v: 1 },
        $set: { 'billing.status': status, paymentStatus: status },
        $push: { 'billing.transactions': transaction }
      }, { new: true, runValidators: true, session });
      if (!updated) return { result: null };
      return {
        result: updated,
        event: {
          action: 'refund.recorded', entityType: 'invoice', entityId: order.id, targetLabel: order.billing.invoiceNumber,
          metadata: { invoiceNumber: order.billing.invoiceNumber, receiptNumber: transaction.receiptNumber, paymentMethod: transaction.method, amount: transaction.amount }
        }
      };
    });
    if (item) {
      await item.populate('billing.transactions.recordedBy', 'name');
      return res.status(201).json({ item, transaction: item.billing.transactions.id(transaction._id) });
    }
  }
  return res.status(409).json({ message: 'The invoice changed while recording the refund. Reload it and try again.' });
});

router.post('/invoices/:orderId/reversals', allowRoles('owner', 'admin'), async (req, res) => {
  const parsed = reversalSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Select the payment receipt and record a reversal reason.' });
  if (!mongoose.isValidObjectId(parsed.data.paymentId)) return res.status(400).json({ message: 'Choose a valid payment receipt.' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const order = await findOrderByInvoice(req.params.orderId, req);
    if (!order) return res.status(404).json({ message: 'Invoice not found.' });
    const original = order.billing.transactions.id(parsed.data.paymentId);
    if (!original || original.type !== 'payment') return res.status(404).json({ message: 'Payment receipt not found.' });
    const adjusted = order.billing.transactions.some(transaction => String(transaction.againstTransaction) === String(original.id));
    if (adjusted) return res.status(409).json({ message: 'A receipt with a refund or reversal cannot be reversed again.' });
    const balanceDue = order.billing.balanceDue;
    const refundedAmount = order.billing.refundedAmount;
    const now = new Date();
    const transaction = {
      _id: new mongoose.Types.ObjectId(),
      type: 'reversal',
      receiptNumber: await nextReceiptNumber(order.branchId, now),
      amount: original.amount,
      method: original.method,
      reference: original.reference,
      note: parsed.data.reason,
      againstTransaction: original._id,
      recordedBy: req.user.id,
      recordedAt: now
    };
    const nextRefunded = roundMoney(refundedAmount + transaction.amount);
    const nextBalance = roundMoney(balanceDue + transaction.amount);
    const status = invoiceStatus(order.billing.totalAmount, order.billing.paidAmount, nextRefunded);
    const item = await runAuditedMutation(req.user, async session => {
      const updated = await LabOrder.findOneAndUpdate({
        _id: order._id,
        branchId: order.branchId,
        ...demoScopeFor(req.user),
        'billing.balanceDue': balanceDue,
        'billing.refundedAmount': refundedAmount,
        'billing.transactions': { $not: { $elemMatch: { againstTransaction: original._id } } },
        __v: order.__v
      }, {
        $inc: { 'billing.refundedAmount': transaction.amount, 'billing.balanceDue': transaction.amount, __v: 1 },
        $set: { 'billing.status': status, paymentStatus: status },
        $push: { 'billing.transactions': transaction }
      }, { new: true, runValidators: true, session });
      if (!updated) return { result: null };
      return {
        result: updated,
        event: {
          action: 'payment.reversed', entityType: 'invoice', entityId: order.id, targetLabel: order.billing.invoiceNumber,
          metadata: { invoiceNumber: order.billing.invoiceNumber, receiptNumber: transaction.receiptNumber, paymentMethod: transaction.method, amount: transaction.amount }
        }
      };
    });
    if (item) {
      await item.populate('billing.transactions.recordedBy', 'name');
      return res.status(201).json({ item, transaction: item.billing.transactions.id(transaction._id) });
    }
  }
  return res.status(409).json({ message: 'The invoice changed while reversing the receipt. Reload it and try again.' });
});

export default router;
