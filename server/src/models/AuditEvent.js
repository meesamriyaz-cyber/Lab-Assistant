import mongoose from 'mongoose';
import { defaultBranchId } from '../config/branch.js';

const auditEventSchema = new mongoose.Schema({
  branchId: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z0-9][a-z0-9-]{0,29}$/, default: defaultBranchId, index: true },
  isDemo: { type: Boolean, default: false, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: {
    type: String,
    enum: [
      'auth.login', 'patient.created', 'test.created', 'test.updated', 'order.created', 'order.status_changed',
      'specimen.status_changed', 'results.saved', 'critical_result.communicated', 'report.released',
      'report.corrected', 'payment.recorded', 'refund.recorded', 'payment.reversed', 'quality.recorded',
      'quality.control_created', 'quality.control_approved', 'quality.control_rejected', 'quality.control_retired', 'quality.reviewed',
      'staff.created', 'staff.status_changed'
    ],
    required: true,
    index: true
  },
  entityType: { type: String, enum: ['patient', 'test', 'order', 'specimen', 'result', 'report', 'invoice', 'quality', 'staff'], required: true },
  entityId: { type: String, required: true, trim: true, maxlength: 64, index: true },
  targetLabel: { type: String, trim: true, maxlength: 120, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, required: true, default: Date.now, index: true }
}, { timestamps: true, versionKey: false });

auditEventSchema.index({ branchId: 1, occurredAt: -1 });
auditEventSchema.index({ entityType: 1, entityId: 1, occurredAt: -1 });

export default mongoose.model('AuditEvent', auditEventSchema);
