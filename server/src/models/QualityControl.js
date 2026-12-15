import mongoose from 'mongoose';
import { defaultBranchId } from '../config/branch.js';

const qualityControlSchema = new mongoose.Schema({
  branchId: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z0-9][a-z0-9-]{0,29}$/, default: defaultBranchId, index: true },
  isDemo: { type: Boolean, default: false, index: true },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true, index: true },
  testVersion: { type: Number, required: true, min: 1 },
  analyteDefinitionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  analyteCode: { type: String, trim: true, uppercase: true, maxlength: 30, default: '' },
  analyteName: { type: String, required: true, trim: true, maxlength: 120 },
  resultType: { type: String, enum: ['numeric', 'text', 'qualitative'], required: true },
  unit: { type: String, trim: true, maxlength: 40, default: '' },
  options: [{ type: String, trim: true, maxlength: 80 }],
  instrument: { type: String, trim: true, maxlength: 120, default: '' },
  controlName: { type: String, required: true, trim: true, maxlength: 120 },
  lotNumber: { type: String, required: true, trim: true, maxlength: 100 },
  expectedValue: { type: String, trim: true, maxlength: 500, default: '' },
  expectedLow: { type: Number, default: null },
  expectedHigh: { type: Number, default: null },
  validityHours: { type: Number, required: true, min: 1, max: 168 },
  version: { type: Number, required: true, min: 1, default: 1 },
  status: { type: String, enum: ['pending_review', 'approved', 'rejected', 'retired'], default: 'pending_review', index: true },
  reviewNote: { type: String, trim: true, maxlength: 1000, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  approvedAt: { type: Date, default: null },
  retiredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  retiredAt: { type: Date, default: null },
  retirementReason: { type: String, trim: true, maxlength: 1000, default: '' }
}, { timestamps: true });

qualityControlSchema.index({ branchId: 1, test: 1, testVersion: 1, analyteDefinitionId: 1, status: 1 });
qualityControlSchema.index({ branchId: 1, test: 1, testVersion: 1, analyteDefinitionId: 1, controlName: 1, lotNumber: 1, instrument: 1, version: 1 }, { unique: true });

export default mongoose.model('QualityControl', qualityControlSchema);
