import mongoose from 'mongoose';
import { defaultBranchId } from '../config/branch.js';

const resultHistorySchema = new mongoose.Schema({
  value: { type: String, maxlength: 5000 },
  comment: { type: String, maxlength: 1000 },
  flag: { type: String, maxlength: 30 },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  changedAt: { type: Date, required: true, default: Date.now }
}, { _id: false });

const specimenEventSchema = new mongoose.Schema({
  status: { type: String, enum: ['collected', 'received', 'rejected', 'recollected'], required: true },
  note: { type: String, trim: true, maxlength: 500, default: '' },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  changedAt: { type: Date, required: true, default: Date.now }
}, { _id: false });

const analyteResultSchema = new mongoose.Schema({
  definitionId: { type: mongoose.Schema.Types.ObjectId },
  code: { type: String, trim: true, uppercase: true, maxlength: 30 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  resultType: { type: String, enum: ['numeric', 'text', 'qualitative'], default: 'numeric' },
  unit: { type: String, trim: true, maxlength: 40, default: '' },
  precision: { type: Number, min: 0, max: 6, default: 2 },
  options: [{ type: String, trim: true, maxlength: 80 }],
  qualityControlRequired: { type: Boolean, default: false },
  qualityValidityHours: { type: Number, min: 1, max: 168, default: 24 },
  required: { type: Boolean, default: true },
  displayOrder: { type: Number, min: 0, default: 0 },
  referenceRange: { type: mongoose.Schema.Types.Mixed, default: null },
  value: { type: String, trim: true, maxlength: 5000, default: '' },
  comment: { type: String, trim: true, maxlength: 1000, default: '' },
  flag: { type: String, enum: ['', 'low', 'high', 'critical_low', 'critical_high'], default: '' },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  enteredAt: { type: Date, default: null },
  criticalAcknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  criticalAcknowledgedAt: { type: Date, default: null },
  criticalContactNote: { type: String, trim: true, maxlength: 500, default: '' },
  history: { type: [resultHistorySchema], default: [] }
}, { _id: true });

const orderItemSchema = new mongoose.Schema({
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  testVersion: { type: Number, required: true, default: 1 },
  code: { type: String, required: true },
  name: { type: String, required: true },
  department: { type: String, default: '' },
  method: { type: String, default: '' },
  sampleType: { type: String, required: true, default: '' },
  container: { type: String, default: '' },
  minimumVolume: { type: String, default: '' },
  barcode: { type: String, trim: true, maxlength: 100 },
  collectionInstructions: { type: String, default: '' },
  patientPreparation: { type: String, default: '' },
  turnaroundHours: { type: Number, min: 0, default: 24 },
  price: { type: Number, required: true, min: 0 },
  specimenStatus: {
    type: String,
    enum: ['pending', 'collected', 'received', 'rejected'],
    default: 'pending'
  },
  specimenStatusChangedAt: { type: Date, default: null },
  specimenStatusChangedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  specimenNote: { type: String, trim: true, maxlength: 500, default: '' },
  specimenEvents: { type: [specimenEventSchema], default: [] },
  analytes: { type: [analyteResultSchema], default: [] }
});

const invoiceLineSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, maxlength: 30 },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  amount: { type: Number, required: true, min: 0 }
}, { _id: false });

const billingTransactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['payment', 'refund', 'reversal'], required: true },
  receiptNumber: { type: String, required: true, trim: true, maxlength: 100 },
  amount: { type: Number, required: true, min: 0.01 },
  method: { type: String, enum: ['cash', 'card', 'upi', 'bank_transfer', 'other'], required: true },
  reference: { type: String, trim: true, maxlength: 120, default: '' },
  note: { type: String, trim: true, maxlength: 500, default: '' },
  againstTransaction: { type: mongoose.Schema.Types.ObjectId, default: null },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recordedAt: { type: Date, required: true, default: Date.now }
}, { _id: true });

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, trim: true, maxlength: 120 },
  status: { type: String, enum: ['unpaid', 'partial', 'paid', 'void'], required: true, default: 'unpaid' },
  issuedAt: { type: Date, required: true, default: Date.now },
  lines: { type: [invoiceLineSchema], default: [] },
  totalAmount: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, required: true, min: 0, default: 0 },
  refundedAmount: { type: Number, required: true, min: 0, default: 0 },
  balanceDue: { type: Number, required: true, min: 0, default: 0 },
  transactions: { type: [billingTransactionSchema], default: [] }
}, { _id: false });

const reportVersionSchema = new mongoose.Schema({
  version: { type: Number, required: true, min: 1 },
  kind: { type: String, enum: ['final', 'correction'], required: true },
  basedOnVersion: { type: Number, min: 1, default: null },
  reason: { type: String, trim: true, maxlength: 500, default: '' },
  releasedAt: { type: Date, required: true },
  releasedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  contentHash: { type: String, required: true, match: /^[a-f0-9]{64}$/ },
  snapshot: { type: mongoose.Schema.Types.Mixed, required: true }
}, { _id: true });

const labOrderSchema = new mongoose.Schema({
  branchId: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z0-9][a-z0-9-]{0,29}$/, default: defaultBranchId, index: true },
  orderNumber: { type: String, required: true, unique: true, index: true },
  demoKey: { type: String, trim: true, maxlength: 80, default: '' },
  isDemo: { type: Boolean, default: false, index: true },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  patientSnapshot: {
    patientCode: { type: String, required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    dateOfBirth: { type: Date, default: null },
    sex: { type: String, default: 'unspecified' },
    phone: { type: String, default: '' }
  },
  items: { type: [orderItemSchema], validate: v => v.length > 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  billing: { type: invoiceSchema, default: undefined },
  status: {
    type: String,
    enum: ['registered', 'collected', 'processing', 'awaiting_review', 'completed', 'cancelled'],
    default: 'registered',
    index: true
  },
  paymentStatus: { type: String, enum: ['unpaid', 'partial', 'paid'], default: 'unpaid' },
  notes: { type: String, trim: true, maxlength: 1000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  resultUpdatedAt: { type: Date, default: null },
  finalizedAt: { type: Date, default: null },
  finalizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reportVersion: { type: Number, default: 0, min: 0 },
  reportVersions: { type: [reportVersionSchema], default: [] }
}, { timestamps: true });

labOrderSchema.index({ status: 1, createdAt: 1 });
labOrderSchema.index({ patient: 1, createdAt: -1 });
labOrderSchema.index({ branchId: 1, status: 1, updatedAt: 1 });
labOrderSchema.index({ branchId: 1, createdAt: -1 });
labOrderSchema.index({ branchId: 1, 'billing.issuedAt': -1 });
labOrderSchema.index({ branchId: 1, isDemo: 1, demoKey: 1 }, { sparse: true });

export default mongoose.model('LabOrder', labOrderSchema);
