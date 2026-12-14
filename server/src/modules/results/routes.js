import { Router } from 'express';
import { z } from 'zod';
import LabOrder from '../../models/LabOrder.js';
import QualityRecord from '../../models/QualityRecord.js';
import { allowRoles } from '../../middleware/auth.js';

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

function valueFlag(analyte, value) {
  if (analyte.resultType !== 'numeric' || value === '') return '';
  const number = Number(value);
  const range = analyte.referenceRange;
  if (!range) return '';
  if (range.criticalLow != null && number <= range.criticalLow) return 'critical_low';
  if (range.criticalHigh != null && number >= range.criticalHigh) return 'critical_high';
  if (range.low != null && number < range.low) return 'low';
  if (range.high != null && number > range.high) return 'high';
  return '';
}

function checkValue(analyte, value) {
  if (analyte.required && value === '') return `${analyte.name} is required.`;
  if (value === '') return '';
  if (analyte.resultType === 'numeric' && !Number.isFinite(Number(value))) {
    return `${analyte.name} must be a number.`;
  }
  if (analyte.resultType === 'qualitative' && !analyte.options.includes(value)) {
    return `${analyte.name} must match one of its configured options.`;
  }
  return '';
}

function allRequiredResultsComplete(order) {
  return order.items.every(item => item.analytes.every(analyte => !analyte.required || analyte.value.trim() !== ''));
}

router.get('/', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const filter = { status: { $in: ['processing', 'awaiting_review'] } };
  const items = await LabOrder.find(filter).sort({ updatedAt: 1 }).limit(100);
  res.json({ items });
});

router.get('/:orderId', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const item = await LabOrder.findById(req.params.orderId);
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

  const order = await LabOrder.findById(req.params.orderId);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (!['processing', 'awaiting_review'].includes(order.status)) {
    return res.status(409).json({ message: 'Move the received specimen into processing before entering results.' });
  }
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
  await order.save();
  res.json({ item: order, changed: changes.length });
});

router.post('/:orderId/critical-ack', allowRoles('owner', 'admin', 'lab_technician', 'doctor'), async (req, res) => {
  const parsed = criticalAckSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Record how the critical result was communicated.' });
  const order = await LabOrder.findById(req.params.orderId);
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
  await order.save();
  res.json({ item: order });
});

router.post('/:orderId/finalize', allowRoles('owner', 'admin', 'doctor'), async (req, res) => {
  const order = await LabOrder.findById(req.params.orderId);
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

  const qualityRequirements = [];
  for (const item of order.items) {
    for (const analyte of item.analytes) {
      if (analyte.qualityControlRequired && analyte.value) {
        qualityRequirements.push({ item, analyte, enteredAt: analyte.enteredAt });
      }
    }
  }
  const qualityHolds = qualityRequirements
    .filter(requirement => !(requirement.enteredAt instanceof Date) || !Number.isFinite(requirement.enteredAt.getTime()))
    .map(({ item, analyte }) => `${item.code}: ${analyte.name}`);
  const timestampedRequirements = qualityRequirements.filter(requirement =>
    requirement.enteredAt instanceof Date && Number.isFinite(requirement.enteredAt.getTime())
  );
  if (timestampedRequirements.length) {
    const earliest = new Date(Math.min(...timestampedRequirements.map(requirement => requirement.enteredAt.getTime())));
    const latest = new Date(Math.max(...timestampedRequirements.map(requirement => requirement.enteredAt.getTime())));
    const [testIds, testVersions] = [
      [...new Set(timestampedRequirements.map(requirement => String(requirement.item.test)))],
      [...new Set(timestampedRequirements.map(requirement => requirement.item.testVersion))]
    ];
    const controls = await QualityRecord.find({
      branchId: order.branchId || 'main',
      test: { $in: testIds },
      testVersion: { $in: testVersions },
      status: 'passed',
      performedAt: { $lte: latest },
      validUntil: { $gte: earliest }
    }).select('test testVersion analyteDefinitionId performedAt validUntil');
    for (const { item, analyte, enteredAt } of timestampedRequirements) {
      const validControl = controls.some(control =>
        String(control.test) === String(item.test) &&
        control.testVersion === item.testVersion &&
        String(control.analyteDefinitionId) === String(analyte.definitionId) &&
        control.performedAt <= enteredAt && control.validUntil >= enteredAt
      );
      if (!validControl) qualityHolds.push(`${item.code}: ${analyte.name}`);
    }
  }
  if (qualityHolds.length) {
    return res.status(409).json({ message: `A passing QC record valid when these results were entered is required: ${qualityHolds.join(', ')}.` });
  }

  order.status = 'completed';
  order.reportVersion += 1;
  order.finalizedAt = new Date();
  order.finalizedBy = req.user.id;
  await order.save();
  res.json({ item: order });
});

export default router;
