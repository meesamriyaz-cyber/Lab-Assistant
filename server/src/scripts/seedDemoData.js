import '../config/env.js';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { defaultBranchId } from '../config/branch.js';
import { nextOrderNumber } from '../modules/orders/numbering.js';
import { snapshotTest } from '../modules/orders/snapshots.js';
import { createReportSnapshot, hashReportSnapshot } from '../modules/reports/snapshot.js';
import User from '../models/User.js';
import Test from '../models/Test.js';
import Patient from '../models/Patient.js';
import LabOrder from '../models/LabOrder.js';
import QualityControl from '../models/QualityControl.js';
import QualityRecord from '../models/QualityRecord.js';
import AuditEvent from '../models/AuditEvent.js';

function assertDemoSeedAllowed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo fixtures cannot be seeded while NODE_ENV=production. Use a separate non-production database.');
  }
  if (!process.env.SEED_DEMO_PASSWORD || process.env.SEED_DEMO_PASSWORD.length < 12) {
    throw new Error('Set SEED_DEMO_PASSWORD to a local test password of at least 12 characters.');
  }
  if (process.env.SEED_ADMIN_PASSWORD && process.env.SEED_DEMO_PASSWORD === process.env.SEED_ADMIN_PASSWORD) {
    throw new Error('Use a demo password that is different from SEED_ADMIN_PASSWORD.');
  }
  if (!process.env.DEMO_SEED_DATABASE) {
    throw new Error('Set DEMO_SEED_DATABASE to the exact MongoDB database name before seeding demo fixtures.');
  }
}

async function upsertDemoUser({ key, name, role, passwordHash }) {
  const email = `demo.${key}.${defaultBranchId}@kdl.test`;
  let user = await User.findOne({ email });
  if (user && user.isDemo !== true) {
    throw new Error(`Refusing to modify non-demo account ${email}.`);
  }
  if (!user) user = new User({ email });
  user.name = name;
  user.role = role;
  user.branchId = defaultBranchId;
  user.isDemo = true;
  user.isActive = true;
  user.passwordHash = passwordHash;
  await user.save();
  return user;
}

async function findOrCreateDemoTest(owner) {
  const code = 'DEMO-ERP-01';
  let test = await Test.findOne({ code });
  if (test && test.isDemo !== true) throw new Error(`Refusing to modify non-demo test ${code}.`);
  if (test) return test;
  return Test.create({
    code,
    name: 'DEMO ONLY · Synthetic workflow panel',
    department: 'DEMO ONLY',
    sampleType: 'Synthetic sample — no patient specimen',
    container: 'Demo container',
    minimumVolume: 'Not applicable',
    collectionInstructions: 'Synthetic fixture only. Do not collect a real specimen.',
    patientPreparation: 'Not applicable — this is a demo fixture.',
    method: 'Synthetic demo method',
    turnaroundHours: 1,
    price: 1,
    isActive: true,
    isDemo: true,
    createdBy: owner.id,
    updatedBy: owner.id,
    analytes: [{
      code: 'DEMO-NUM',
      name: 'DEMO ONLY · Synthetic numeric parameter',
      resultType: 'numeric',
      unit: 'demo units',
      precision: 2,
      qualityControlRequired: true,
      qualityValidityHours: 24,
      required: true,
      displayOrder: 0,
      referenceRanges: [{
        sex: 'any',
        low: 0,
        high: 100,
        text: 'DEMO ONLY · Synthetic interval; not clinically valid'
      }]
    }]
  });
}

async function findOrCreateDemoPatient(receptionist) {
  const patientCode = `DEMO-${defaultBranchId.toUpperCase()}-001`;
  let patient = await Patient.findOne({ patientCode });
  if (patient && patient.isDemo !== true) throw new Error(`Refusing to modify non-demo patient ${patientCode}.`);
  if (patient) return patient;
  return Patient.create({
    branchId: defaultBranchId,
    patientCode,
    isDemo: true,
    firstName: 'DEMO ONLY',
    lastName: 'Synthetic Patient',
    dateOfBirth: new Date('1990-01-01T00:00:00.000Z'),
    sex: 'unspecified',
    phone: '0000000000',
    email: `demo.patient.${defaultBranchId}@kdl.test`,
    address: 'Synthetic demo record — no real patient address',
    notes: 'DEMO ONLY. No real patient data. Delete with the demo cleanup script before rollout.',
    createdBy: receptionist.id
  });
}

async function findOrCreateDemoControl({ test, owner, reviewer, now }) {
  const analyte = test.analytes[0];
  let control = await QualityControl.findOne({
    branchId: defaultBranchId,
    isDemo: true,
    test: test._id,
    testVersion: test.version,
    analyteDefinitionId: analyte._id,
    controlName: 'DEMO ONLY · Synthetic control',
    lotNumber: 'DEMO-LOT-001',
    instrument: 'Demo instrument'
  });
  if (control) return control;
  return QualityControl.create({
    branchId: defaultBranchId,
    isDemo: true,
    test: test._id,
    testVersion: test.version,
    analyteDefinitionId: analyte._id,
    analyteCode: analyte.code,
    analyteName: analyte.name,
    resultType: analyte.resultType,
    unit: analyte.unit,
    options: analyte.options,
    instrument: 'Demo instrument',
    controlName: 'DEMO ONLY · Synthetic control',
    lotNumber: 'DEMO-LOT-001',
    expectedLow: 40,
    expectedHigh: 60,
    expectedValue: '',
    validityHours: 24,
    version: 1,
    status: 'approved',
    reviewNote: 'Synthetic demo fixture. The limits are not clinically valid.',
    createdBy: owner.id,
    approvedBy: reviewer.id,
    approvedAt: new Date(now.getTime() - 60 * 60 * 1000)
  });
}

async function ensurePassingDemoQc({ control, test, technician, reviewer, now }) {
  const valid = await QualityRecord.findOne({
    branchId: defaultBranchId,
    isDemo: true,
    controlDefinition: control._id,
    reviewStatus: 'accepted',
    status: 'passed',
    validUntil: { $gt: now }
  });
  if (valid) return valid;
  const performedAt = new Date(now.getTime() - 10 * 60 * 1000);
  return QualityRecord.create({
    branchId: defaultBranchId,
    isDemo: true,
    controlDefinition: control._id,
    controlDefinitionVersion: control.version,
    test: control.test,
    testVersion: control.testVersion,
    analyteDefinitionId: control.analyteDefinitionId,
    analyteCode: control.analyteCode,
    analyteName: control.analyteName,
    resultType: control.resultType,
    unit: control.unit,
    instrument: control.instrument,
    controlName: control.controlName,
    lotNumber: control.lotNumber,
    observedValue: '50.00',
    expectedValue: control.expectedValue,
    expectedLow: control.expectedLow,
    expectedHigh: control.expectedHigh,
    status: 'passed',
    reviewStatus: 'accepted',
    reviewNote: 'Synthetic demo observation reviewed by the seeded demo reviewer.',
    performedAt,
    validUntil: new Date(performedAt.getTime() + 24 * 60 * 60 * 1000),
    recordedBy: technician.id,
    reviewedBy: reviewer.id,
    reviewedAt: new Date(now.getTime() - 5 * 60 * 1000),
    actionTaken: ''
  });
}

async function createDemoOrder({ demoKey, state, test, patient, receptionist, technician, reviewer }) {
  const existing = await LabOrder.findOne({ branchId: defaultBranchId, isDemo: true, demoKey });
  if (existing) {
    if (state === 'completed' && !existing.reportVersions.some(version => version.kind === 'final')) {
      const releasedAt = new Date();
      const snapshot = createReportSnapshot(existing);
      existing.status = 'completed';
      existing.finalizedAt = releasedAt;
      existing.finalizedBy = reviewer.id;
      existing.reportVersion = 1;
      existing.reportVersions.push({
        version: 1,
        kind: 'final',
        reason: '',
        releasedAt,
        releasedBy: reviewer.id,
        contentHash: hashReportSnapshot(snapshot),
        snapshot
      });
      await existing.save();
    }
    return existing;
  }

  const createdAt = new Date();
  const orderNumber = await nextOrderNumber(undefined, defaultBranchId, createdAt);
  const items = [snapshotTest(test, patient, createdAt)];
  items[0].barcode = `${orderNumber}-01`;
  if (state !== 'registered') {
    items[0].specimenStatus = 'received';
    items[0].specimenStatusChangedAt = createdAt;
    items[0].specimenStatusChangedBy = technician.id;
    items[0].specimenEvents.push(
      { status: 'collected', note: 'Demo fixture', changedBy: receptionist.id, changedAt: createdAt },
      { status: 'received', note: 'Demo fixture', changedBy: technician.id, changedAt: createdAt }
    );
    const analyte = items[0].analytes[0];
    analyte.value = '42.00';
    analyte.comment = 'DEMO ONLY · Synthetic result';
    analyte.enteredBy = technician.id;
    analyte.enteredAt = createdAt;
  }

  const order = await LabOrder.create({
    branchId: defaultBranchId,
    isDemo: true,
    demoKey,
    orderNumber,
    patient: patient.id,
    patientSnapshot: {
      patientCode: patient.patientCode,
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      sex: patient.sex,
      phone: patient.phone
    },
    items,
    totalAmount: 1,
    billing: {
      invoiceNumber: `INV-${orderNumber}`,
      status: 'unpaid',
      issuedAt: createdAt,
      lines: [{ code: test.code, name: test.name, amount: 1 }],
      totalAmount: 1,
      paidAmount: 0,
      refundedAmount: 0,
      balanceDue: 1
    },
    status: state === 'registered' ? 'registered' : state,
    paymentStatus: 'unpaid',
    notes: 'DEMO ONLY. Synthetic fixture; not a clinical record.',
    createdBy: receptionist.id
  });

  if (state === 'completed') {
    const releasedAt = new Date();
    const snapshot = createReportSnapshot(order);
    order.status = 'completed';
    order.finalizedAt = releasedAt;
    order.finalizedBy = reviewer.id;
    order.reportVersion = 1;
    order.reportVersions.push({
      version: 1,
      kind: 'final',
      reason: '',
      releasedAt,
      releasedBy: reviewer.id,
      contentHash: hashReportSnapshot(snapshot),
      snapshot
    });
    await order.save();
  }
  return order;
}

try {
  assertDemoSeedAllowed();
  await connectDatabase();
  if (mongoose.connection.name !== process.env.DEMO_SEED_DATABASE) {
    throw new Error(`Connected to database "${mongoose.connection.name}", but DEMO_SEED_DATABASE is "${process.env.DEMO_SEED_DATABASE}". Refusing to seed.`);
  }
  const passwordHash = await bcrypt.hash(process.env.SEED_DEMO_PASSWORD, 12);
  const [owner, receptionist, technician, reviewer] = await Promise.all([
    upsertDemoUser({ key: 'owner', name: 'Demo Owner', role: 'owner', passwordHash }),
    upsertDemoUser({ key: 'reception', name: 'Demo Receptionist', role: 'receptionist', passwordHash }),
    upsertDemoUser({ key: 'technician', name: 'Demo Technician', role: 'lab_technician', passwordHash }),
    upsertDemoUser({ key: 'reviewer', name: 'Demo Reviewer', role: 'doctor', passwordHash })
  ]);
  const test = await findOrCreateDemoTest(owner);
  const patient = await findOrCreateDemoPatient(receptionist);
  const control = await findOrCreateDemoControl({ test, owner, reviewer, now: new Date() });
  await ensurePassingDemoQc({ control, test, technician, reviewer, now: new Date() });
  const worklistOrder = await createDemoOrder({ demoKey: 'demo-worklist', state: 'registered', test, patient, receptionist, technician, reviewer });
  const reviewOrder = await createDemoOrder({ demoKey: 'demo-review', state: 'awaiting_review', test, patient, receptionist, technician, reviewer });
  const reportOrder = await createDemoOrder({ demoKey: 'demo-report', state: 'completed', test, patient, receptionist, technician, reviewer });

  await AuditEvent.updateOne(
    { branchId: defaultBranchId, isDemo: true, action: 'patient.created', entityId: patient.id },
    { $setOnInsert: {
      branchId: defaultBranchId,
      isDemo: true,
      actor: receptionist.id,
      action: 'patient.created',
      entityType: 'patient',
      entityId: patient.id,
      targetLabel: patient.patientCode,
      metadata: {},
      occurredAt: new Date()
    } },
    { upsert: true }
  );

  console.log('Created or reused isolated synthetic fixtures for branch:', defaultBranchId);
  console.log('Demo owner: demo.owner.' + defaultBranchId + '@kdl.test');
  console.log('Demo receptionist: demo.reception.' + defaultBranchId + '@kdl.test');
  console.log('Demo technician: demo.technician.' + defaultBranchId + '@kdl.test');
  console.log('Demo reviewer: demo.reviewer.' + defaultBranchId + '@kdl.test');
  console.log('Use SEED_DEMO_PASSWORD for each demo account. Demo orders:', worklistOrder.orderNumber, reviewOrder.orderNumber, reportOrder.orderNumber);
  console.log('All seeded records are marked isDemo=true and are isolated from regular users.');
  console.log('Order and receipt sequence counters are intentionally retained if demo data is later removed.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
