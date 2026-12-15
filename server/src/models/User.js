import mongoose from 'mongoose';
import { defaultBranchId } from '../config/branch.js';

const userSchema = new mongoose.Schema({
  branchId: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z0-9][a-z0-9-]{0,29}$/, default: defaultBranchId, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  isDemo: { type: Boolean, default: false, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: {
    type: String,
    enum: ['owner', 'admin', 'receptionist', 'lab_technician', 'doctor', 'cashier'],
    default: 'receptionist'
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

userSchema.index({ branchId: 1, createdAt: -1 });

export default mongoose.model('User', userSchema);
