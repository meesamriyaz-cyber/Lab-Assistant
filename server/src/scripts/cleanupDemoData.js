import '../config/env.js';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Test from '../models/Test.js';
import LabOrder from '../models/LabOrder.js';
import QualityControl from '../models/QualityControl.js';
import QualityRecord from '../models/QualityRecord.js';
import AuditEvent from '../models/AuditEvent.js';

const demoCollections = [
  ['AuditEvent', AuditEvent],
  ['QualityRecord', QualityRecord],
  ['QualityControl', QualityControl],
  ['LabOrder', LabOrder],
  ['Patient', Patient],
  ['Test', Test],
  ['User', User]
];

function assertCleanupAllowed() {
  if (!process.env.DEMO_CLEANUP_DATABASE) {
    throw new Error('Set DEMO_CLEANUP_DATABASE to the exact MongoDB database name before cleanup.');
  }
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_DEMO_CLEANUP !== 'yes') {
    throw new Error('Production cleanup is disabled. Set ALLOW_PRODUCTION_DEMO_CLEANUP=yes only for the approved rollout cleanup.');
  }
}

try {
  assertCleanupAllowed();
  await connectDatabase();

  const databaseName = mongoose.connection.name;
  if (databaseName !== process.env.DEMO_CLEANUP_DATABASE) {
    throw new Error(`Connected to database "${databaseName}", but DEMO_CLEANUP_DATABASE is "${process.env.DEMO_CLEANUP_DATABASE}". Refusing cleanup.`);
  }

  const counts = await Promise.all(demoCollections.map(async ([name, Model]) => [name, await Model.countDocuments({ isDemo: true })]));
  console.log(`Database: ${databaseName}`);
  console.log('Records marked isDemo=true:');
  for (const [name, count] of counts) console.log(`  ${name}: ${count}`);

  if (!process.argv.includes('--confirm')) {
    console.log('Dry run only. No records were deleted. Add -- --confirm to delete these demo records.');
  } else {
    for (const [name, Model] of demoCollections) {
      const result = await Model.deleteMany({ isDemo: true });
      console.log(`Deleted ${result.deletedCount} ${name} demo records.`);
    }
    console.log('Demo cleanup complete. Shared sequence counters were left untouched.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
