import mongoose from 'mongoose';
import { defaultBranchId } from '../config/branch.js';

const patientSchema = new mongoose.Schema({
  branchId: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z0-9][a-z0-9-]{0,29}$/, default: defaultBranchId, index: true },
  patientCode: { type: String, required: true, unique: true, index: true },
  isDemo: { type: Boolean, default: false, index: true },
  firstName: { type: String, required: true, trim: true, maxlength: 80 },
  lastName: { type: String, required: true, trim: true, maxlength: 80 },
  dateOfBirth: { type: Date },
  sex: { type: String, enum: ['female', 'male', 'other', 'unspecified'], default: 'unspecified' },
  phone: { type: String, trim: true, maxlength: 30 },
  email: { type: String, trim: true, lowercase: true, maxlength: 160 },
  address: { type: String, trim: true, maxlength: 500 },
  notes: { type: String, trim: true, maxlength: 1000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

patientSchema.index({ branchId: 1, createdAt: -1 });
patientSchema.index({ branchId: 1, firstName: 1, lastName: 1 });
patientSchema.index({ phone: 1 });

export default mongoose.model('Patient', patientSchema);
