import { Router } from 'express';
import { z } from 'zod';
import LabOrder from '../../models/LabOrder.js';
import { getQualityHolds } from '../quality/holds.js';
import { allRequiredResultsComplete, checkValue, valueFlag } from './validation.js';
import { createReportSnapshot, hashReportSnapshot } from '../reports/snapshot.js';
import { allowRoles } from '../../middleware/auth.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor } from '../../config/demo.js';

const router = Router();
const resultSchema = z.object({
  items: z.array(z.object({
    itemId: z.string().min(1),
    analytes: z.array(z.object({
      analyteId: z.string().min(1),
      value: z.string().trim().max(5000),
      comment: z.string().trim().max(1000).optional().default('')
    })).max(40)
  })).min(1).max(30)
});
const criticalAckSchema = z.object({
  itemId: z.string().min(1),
  analyteId: z.string().min(1),
  note: z.string().trim().min(3).max(500)
});

router.get('/', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const filter = { branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: { $in: ['processing', 'awaiting_review'] } };
  const items = await LabOrder.find(filter).sort({ updatedAt: 1 }).limit(100);
  res.json({ items });
});

router.get('/:orderId', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const item = await LabOrder.findOne({ _id: req.params.orderId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!item) return res.status(404).json({ message: 'Order not found.' });
  res.json({ item });
});

router.patch('/:orderId', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const parsed = resultSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Check the result values and try again.',
      errors: parsed.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message }))
    });
  }

  const order = await LabOrder.findOne({ _id: req.params.orderId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (!['processing', 'awaiting_review'].includes(order.status)) {
    return res.status(409).json({ message: 'Move the received specimen into processing before entering results.' });
  }
  const originalStatus = order.status;
  const now = new Date();
  const changes = [];
  for (const submittedItem of parsed.data.items) {
    const item = order.items.id(submittedItem.itemId);
    if (!item) return res.status(400).json({ message: 'A selected test does not belong to this order.' });
    if (item.specimenStatus !== 'received') {
      return res.status(409).json({ message: `The ${item.name} specimen must be received before results are entered.` });
    }
    for (const submitted of submittedItem.analytes) {
      const analyte = item.analytes.id(submitted.analyteId);
      if (!analyte) return res.status(400).json({ message: 'A selected parameter does not belong to this test.' });
      const value = submitted.value.trim();
      const problem = checkValue(analyte, value);
      if (problem) return res.status(400).json({ message: problem });
      const flag = valueFlag(analyte, value);
      const previousValue = analyte.value || '';
      const previousComment = analyte.comment || '';
      const previousFlag = analyte.flag || '';
      if (previousValue !== value || previousComment !== submitted.comment || previousFlag !== flag) {
        analyte.history.push({ value: previousValue, comment: previousComment, flag: previousFlag, changedBy: req.user.id, changedAt: now });
        analyte.value = value;
        analyte.comment = submitted.comment;
        analyte.flag = flag;
        analyte.enteredBy = req.user.id;
        analyte.enteredAt = now;
        if (previousValue !== value || !flag.startsWith('critical_')) {
          analyte.criticalAcknowledgedBy = null;
          analyte.criticalAcknowledgedAt = null;
          analyte.criticalContactNote = '';
        }
        changes.push({ itemId: item.id, analyteId: analyte.id });
      }
    }
  }
  order.resultUpdatedAt = now;
  order.status = allRequiredResultsComplete(order) ? 'awaiting_review' : 'processing';
  const updated = await runAuditedMutation(req.user, async session => {
    const saved = await LabOrder.findOneAndUpdate({
      _id: order._id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: originalStatus, __v: order.__v
    }, {
      $set: {
        items: order.items.map(item => item.toObject({ depopulate: true })),
        resultUpdatedAt: now,
        status: allRequiredResultsComplete(order) ? 'awaiting_review' : 'processing'
      },
      $inc: { __v: 1 }
    }, { new: true, runValidators: true, session });
    if (!saved) return { result: null };
    return {
      result: saved,
      event: changes.length ? {
        action: 'results.saved', entityType: 'result', entityId: saved.id, targetLabel: saved.orderNumber,
        metadata: { orderNumber: saved.orderNumber, changedCount: changes.length }
      } : null
    };
  });
  if (!updated) return res.status(409).json({ message: 'The order changed while results were being saved. Reload and try again.' });
  res.json({ item: updated, changed: changes.length });
});

router.post('/:orderId/critical-ack', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const parsed = criticalAckSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Record how the critical result was communicated.' });
  const order = await LabOrder.findOne({ _id: req.params.orderId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (['completed', 'cancelled'].includes(order.status)) return res.status(409).json({ message: 'This order is locked.' });
  const item = order.items.id(parsed.data.itemId);
  const analyte = item?.analytes.id(parsed.data.analyteId);
  if (!analyte || !(analyte.flag || '').startsWith('critical_')) {
    return res.status(400).json({ message: 'That parameter is not currently flagged as critical.' });
  }
  analyte.criticalAcknowledgedBy = req.user.id;
  analyte.criticalAcknowledgedAt = new Date();
  analyte.criticalContactNote = parsed.data.note;
  const updated = await runAuditedMutation(req.user, async session => {
    const saved = await LabOrder.findOneAndUpdate({
      _id: order._id, branchId: branchIdFor(req.user), ...demoScopeFor(req.user), status: order.status, __v: order.__v
    }, {
      $set: { items: order.items.map(entry => entry.toObject({ depopulate: true })) },
      $inc: { __v: 1 }
    }, { new: true, runValidators: true, session });
    if (!saved) return { result: null };
    return {
      result: saved,
      event: {
        action: 'critical_result.communicated', entityType: 'result', entityId: saved.id, targetLabel: saved.orderNumber,
        metadata: { orderNumber: saved.orderNumber, changedCount: 1 }
      }
    };
  });
  if (!updated) return res.status(409).json({ message: 'The order changed while critical communication was being recorded. Reload and try again.' });
  res.json({ item: updated });
});

router.post('/:orderId/finalize', allowRoles('owner', 'admin', 'doctor'), async (req, res) => {
  const order = await LabOrder.findOne({ _id: req.params.orderId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.status === 'completed') return res.status(409).json({ message: 'This report has already been released.' });
  if (order.status !== 'awaiting_review') return res.status(409).json({ message: 'Save complete results and send the order for review first.' });
  if (order.items.some(item => item.specimenStatus !== 'received')) {
    return res.status(409).json({ message: 'Every ordered specimen must be received before report release.' });
  }
  if (!allRequiredResultsComplete(order)) return res.status(409).json({ message: 'Complete every required parameter before report release.' });
  const criticalValues = order.items.flatMap(item => item.analytes
    .filter(analyte => (analyte.flag || '').startsWith('critical_') && !analyte.criticalAcknowledgedAt)
    .map(analyte => `${item.code}: ${analyte.name}`));
  if (criticalValues.length) {
    return res.status(409).json({ message: `Record critical-result communication before release: ${criticalValues.join(', ')}.` });
  }

  const qualityHolds = await getQualityHolds(order);
  if (qualityHolds.length) {
    return res.status(409).json({ message: `A passing QC record valid when these results were entered is required: ${qualityHolds.join(', ')}.` });
  }

  const version = order.reportVersion + 1;
  const releasedAt = new Date();
  const snapshot = createReportSnapshot(order);
  const contentHash = hashReportSnapshot(snapshot);
  const item = await runAuditedMutation(req.user, async session => {
    const updated = await LabOrder.findOneAndUpdate({
      _id: order._id,
      branchId: branchIdFor(req.user),
      ...demoScopeFor(req.user),
      status: 'awaiting_review',
      reportVersion: order.reportVersion,
      __v: order.__v
    }, {
      $set: { status: 'completed', finalizedAt: releasedAt, finalizedBy: req.user.id },
      $inc: { reportVersion: 1, __v: 1 },
      $push: { reportVersions: {
        version,
        kind: 'final',
        reason: '',
        releasedAt,
        releasedBy: req.user.id,
        contentHash,
        snapshot
      } }
    }, { new: true, runValidators: true, session });
    if (!updated) return { result: null };
    return {
      result: updated,
      event: {
        action: 'report.released', entityType: 'report', entityId: order.id, targetLabel: order.orderNumber,
        metadata: { orderNumber: order.orderNumber, reportVersion: version, contentHash }
      }
    };
  });
  if (!item) return res.status(409).json({ message: 'The report changed while it was being released. Reload the order.' });
  res.json({ item });
});

export default router;
