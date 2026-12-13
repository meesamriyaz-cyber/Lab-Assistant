import mongoose from 'mongoose';

const testSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  department: { type: String, required: true, trim: true, maxlength: 100 },
  sampleType: { type: String, required: true, trim: true, maxlength: 100 },
  turnaroundHours: { type: Number, min: 0, default: 24 },
  price: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Test', testSchema);
