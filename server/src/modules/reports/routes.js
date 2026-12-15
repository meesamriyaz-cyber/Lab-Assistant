import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import LabOrder from '../../models/LabOrder.js';
import { allowRoles } from '../../middleware/auth.js';
import { getQualityHolds } from '../quality/holds.js';
import { allRequiredResultsComplete, checkValue, valueFlag } from '../results/validation.js';
import { createReportSnapshot, hashReportSnapshot } from './snapshot.js';
import { runAuditedMutation } from '../audit/transactions.js';
import { branchIdFor } from '../../config/branch.js';
import { demoScopeFor } from '../../config/demo.js';

const router = Router();
const readRoles = ['owner', 'admin', 'receptionist', 'lab_technician', 'doctor'];
const correctionRoles = ['owner', 'admin', 'doctor'];
const correctionSchema = z.object({
  reason: z.string().trim().min(3).max(500),
  criticalCommunicationNote: z.string().trim().max(500).optional().default(''),
  items: z.array(z.object({
    itemId: z.string().min(1),
    analytes: z.array(z.object({
      analyteId: z.string().min(1),
      value: z.string().trim().max(5000),
      comment: z.string().trim().max(1000).optional().default('')
    })).max(40)
  })).min(1).max(30)
});

function asVersionMetadata(entry) {
  return {
    version: entry.version,
    kind: entry.kind,
    basedOnVersion: entry.basedOnVersion || null,
    reason: entry.reason || '',
    releasedAt: entry.releasedAt,
    releasedBy: entry.releasedBy,
    contentHash: entry.contentHash
  };
}

router.get('/:orderId', allowRoles(...readRoles), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.orderId)) return res.status(404).json({ message: 'Order not found.' });
  const order = await LabOrder.findOne({ _id: req.params.orderId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) })
    .populate('finalizedBy', 'name role')
    .populate('reportVersions.releasedBy', 'name role');
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.status !== 'completed' || !order.finalizedAt) {
    return res.status(409).json({ message: 'This report has not been finalized.' });
  }

  const requestedVersion = req.query.version == null ? order.reportVersion : Number(req.query.version);
  if (!Number.isInteger(requestedVersion) || requestedVersion < 1) {
    return res.status(400).json({ message: 'Choose a valid report version.' });
  }
  const versionEntry = order.reportVersions.find(entry => entry.version === requestedVersion);
  const legacyCurrent = order.reportVersions.length === 0 && requestedVersion === order.reportVersion;
  if (!versionEntry && !legacyCurrent) return res.status(404).json({ message: 'Report version not found.' });

  const snapshot = versionEntry?.snapshot || createReportSnapshot(order);
  const releasedAt = versionEntry?.releasedAt || order.finalizedAt;
  const releasedBy = versionEntry?.releasedBy || order.finalizedBy;
  const item = {
    _id: order.id,
    status: order.status,
    orderNumber: snapshot.orderNumber,
    patientSnapshot: snapshot.patientSnapshot,
    createdAt: snapshot.createdAt,
    items: snapshot.items,
    finalizedAt: releasedAt,
    finalizedBy: releasedBy,
    reportVersion: requestedVersion,
    latestReportVersion: order.reportVersion,
    reportKind: versionEntry?.kind || 'final',
    basedOnVersion: versionEntry?.basedOnVersion || null,
    correctionReason: versionEntry?.reason || '',
    contentHash: versionEntry?.contentHash || null,
    hashValid: versionEntry ? hashReportSnapshot(snapshot) === versionEntry.contentHash : null,
    isCurrent: requestedVersion === order.reportVersion,
    reportVersions: order.reportVersions.map(asVersionMetadata)
  };
  res.json({ item });
});

router.post('/:orderId/corrections', allowRoles(...correctionRoles), async (req, res) => {
  const parsed = correctionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Enter a correction reason and check the corrected values.',
      errors: parsed.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message }))
    });
  }
  if (!mongoose.isValidObjectId(req.params.orderId)) return res.status(404).json({ message: 'Order not found.' });
  const order = await LabOrder.findOne({ _id: req.params.orderId, branchId: branchIdFor(req.user), ...demoScopeFor(req.user) });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.status !== 'completed' || !order.finalizedAt || order.reportVersion < 1) {
    return res.status(409).json({ message: 'Only a released report can be corrected.' });
  }

  const legacyBaselineSnapshot = order.reportVersions.length === 0 ? createReportSnapshot(order) : null;
  const now = new Date();
  let changed = 0;
  for (const submittedItem of parsed.data.items) {
    const item = order.items.id(submittedItem.itemId);
    if (!item) return res.status(400).json({ message: 'A selected test does not belong to this order.' });
    if (item.specimenStatus !== 'received') return res.status(409).json({ message: `The ${item.name} specimen is not in a reportable state.` });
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
        analyte.criticalAcknowledgedBy = null;
        analyte.criticalAcknowledgedAt = null;
        analyte.criticalContactNote = '';
        changed += 1;
      }
    }
  }
  if (!changed) return res.status(400).json({ message: 'The correction does not change any result or comment.' });
  if (!allRequiredResultsComplete(order)) return res.status(409).json({ message: 'Corrected report must keep every required parameter complete.' });

  const criticalValues = order.items.flatMap(item => item.analytes
    .filter(analyte => (analyte.flag || '').startsWith('critical_') && !analyte.criticalAcknowledgedAt)
    .map(analyte => ({ item, analyte })));
  if (criticalValues.length && parsed.data.criticalCommunicationNote.length < 3) {
    return res.status(409).json({ message: 'Record how corrected critical results were communicated before releasing this version.' });
  }
  for (const { analyte } of criticalValues) {
    analyte.criticalAcknowledgedBy = req.user.id;
    analyte.criticalAcknowledgedAt = now;
    analyte.criticalContactNote = parsed.data.criticalCommunicationNote;
  }

  const qualityHolds = await getQualityHolds(order);
  if (qualityHolds.length) {
    return res.status(409).json({ message: `A passing QC record valid when corrected results were entered is required: ${qualityHolds.join(', ')}.` });
  }

  const currentVersion = order.reportVersion;
  const nextVersion = currentVersion + 1;
  const snapshot = createReportSnapshot(order);
  const releasedAt = now;
  const versionsToAppend = [];
  if (order.reportVersions.length === 0) {
    versionsToAppend.push({
      version: currentVersion,
      kind: 'final',
      reason: '',
      releasedAt: order.finalizedAt,
      releasedBy: order.finalizedBy,
      contentHash: hashReportSnapshot(legacyBaselineSnapshot),
      snapshot: legacyBaselineSnapshot
    });
  }
  versionsToAppend.push({
    version: nextVersion,
    kind: 'correction',
    basedOnVersion: currentVersion,
    reason: parsed.data.reason,
    releasedAt,
    releasedBy: req.user.id,
    contentHash: hashReportSnapshot(snapshot),
    snapshot
  });

  const updated = await runAuditedMutation(req.user, async session => {
    const item = await LabOrder.findOneAndUpdate({
      _id: order._id,
      branchId: branchIdFor(req.user),
      ...demoScopeFor(req.user),
      status: 'completed',
      reportVersion: currentVersion,
      __v: order.__v
    }, {
      $set: {
        items: order.items.map(orderItem => orderItem.toObject({ depopulate: true })),
        reportVersion: nextVersion,
        finalizedAt: releasedAt,
        finalizedBy: req.user.id
      },
      $push: { reportVersions: { $each: versionsToAppend } },
      $inc: { __v: 1 }
    }, { new: true, runValidators: true, session });
    if (!item) return { result: null };
    return {
      result: item,
      event: {
        action: 'report.corrected', entityType: 'report', entityId: order.id, targetLabel: order.orderNumber,
        metadata: { orderNumber: order.orderNumber, reportVersion: nextVersion, contentHash: hashReportSnapshot(snapshot) }
      }
    };
  });
  if (!updated) return res.status(409).json({ message: 'The report changed while the correction was being released. Reload it and try again.' });
  res.status(201).json({ item: updated, reportVersion: nextVersion });
});

export default router;
