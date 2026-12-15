import mongoose from 'mongoose';
import { defaultBranchId } from '../config/branch.js';

const qualityRecordSchema = new mongoose.Schema({
  branchId: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z0-9][a-z0-9-]{0,29}$/, default: defaultBranchId, index: true },
  isDemo: { type: Boolean, default: false, index: true },
  controlDefinition: { type: mongoose.Schema.Types.ObjectId, ref: 'QualityControl', required: true, index: true },
  controlDefinitionVersion: { type: Number, required: true, min: 1 },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true, index: true },
  testVersion: { type: Number, required: true, min: 1 },
  analyteDefinitionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  analyteCode: { type: String, trim: true, uppercase: true, maxlength: 30 },
  analyteName: { type: String, required: true, trim: true, maxlength: 120 },
  resultType: { type: String, enum: ['numeric', 'text', 'qualitative'], required: true },
  unit: { type: String, trim: true, maxlength: 40, default: '' },
  instrument: { type: String, trim: true, maxlength: 120, default: '' },
  controlName: { type: String, required: true, trim: true, maxlength: 120 },
  lotNumber: { type: String, required: true, trim: true, maxlength: 100 },
  observedValue: { type: String, required: true, trim: true, maxlength: 500 },
  expectedValue: { type: String, trim: true, maxlength: 500, default: '' },
  expectedLow: { type: Number, default: null },
  expectedHigh: { type: Number, default: null },
  status: { type: String, enum: ['passed', 'failed'], required: true, index: true },
  reviewStatus: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending', index: true },
  reviewNote: { type: String, trim: true, maxlength: 1000, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  performedAt: { type: Date, required: true, index: true },
  validUntil: { type: Date, required: true },
  actionTaken: { type: String, trim: true, maxlength: 1000, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

qualityRecordSchema.index({ test: 1, analyteDefinitionId: 1, testVersion: 1, status: 1, performedAt: -1 });
qualityRecordSchema.index({ branchId: 1, controlDefinition: 1, performedAt: -1 });

export default mongoose.model('QualityRecord', qualityRecordSchema);
