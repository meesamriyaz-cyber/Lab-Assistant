import mongoose from 'mongoose';

const referenceRangeSchema = new mongoose.Schema({
  sex: { type: String, enum: ['any', 'female', 'male'], default: 'any' },
  ageMinDays: { type: Number, min: 0, default: null },
  ageMaxDays: { type: Number, min: 0, default: null },
  low: { type: Number, default: null },
  high: { type: Number, default: null },
  criticalLow: { type: Number, default: null },
  criticalHigh: { type: Number, default: null },
  text: { type: String, trim: true, maxlength: 200 },
  effectiveFrom: { type: Date, default: null },
  effectiveTo: { type: Date, default: null }
}, { _id: true });

const analyteSchema = new mongoose.Schema({
  code: { type: String, trim: true, uppercase: true, maxlength: 30 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  resultType: { type: String, enum: ['numeric', 'text', 'qualitative'], default: 'numeric' },
  unit: { type: String, trim: true, maxlength: 40, default: '' },
  precision: { type: Number, min: 0, max: 6, default: 2 },
  options: [{ type: String, trim: true, maxlength: 80 }],
  referenceRanges: { type: [referenceRangeSchema], default: [] },
  qualityControlRequired: { type: Boolean, default: false },
  qualityValidityHours: { type: Number, min: 1, max: 168, default: 24 },
  required: { type: Boolean, default: true },
  displayOrder: { type: Number, min: 0, default: 0 }
}, { _id: true });

const testSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
  isDemo: { type: Boolean, default: false, index: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  department: { type: String, required: true, trim: true, maxlength: 100 },
  sampleType: { type: String, required: true, trim: true, maxlength: 100 },
  container: { type: String, trim: true, maxlength: 100, default: '' },
  minimumVolume: { type: String, trim: true, maxlength: 50, default: '' },
  collectionInstructions: { type: String, trim: true, maxlength: 500, default: '' },
  patientPreparation: { type: String, trim: true, maxlength: 500, default: '' },
  method: { type: String, trim: true, maxlength: 120, default: '' },
  turnaroundHours: { type: Number, min: 0, default: 24 },
  price: { type: Number, required: true, min: 0 },
  analytes: { type: [analyteSchema], default: [] },
  version: { type: Number, required: true, min: 1, default: 1 },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

testSchema.index({ department: 1, name: 1 });

export default mongoose.model('Test', testSchema);
