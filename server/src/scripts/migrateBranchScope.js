import '../config/env.js';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import LabOrder from '../models/LabOrder.js';
import QualityControl from '../models/QualityControl.js';
import QualityRecord from '../models/QualityRecord.js';
import AuditEvent from '../models/AuditEvent.js';
import { defaultBranchId } from '../config/branch.js';

try {
  await connectDatabase();
  const collections = [User, Patient, LabOrder, QualityControl, QualityRecord, AuditEvent];
  const results = await Promise.all(collections.map(model => model.updateMany(
    { $or: [{ branchId: { $exists: false } }, { branchId: null }, { branchId: '' }] },
    { $set: { branchId: defaultBranchId } }
  )));
  const migrated = results.reduce((sum, result) => sum + result.modifiedCount, 0);
  console.log(`Assigned ${migrated} existing records to branch "${defaultBranchId}".`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
