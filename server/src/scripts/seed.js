import '../config/env.js';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import User from '../models/User.js';
import Test from '../models/Test.js';
import { defaultBranchId } from '../config/branch.js';

try {
  await connectDatabase();
  const name = process.env.SEED_ADMIN_NAME;
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!name || !email || !password || password.length < 12) {
    throw new Error('Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and a SEED_ADMIN_PASSWORD of at least 12 characters in .env');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Administrator already exists: ${email}`);
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({ name, email, passwordHash, role: 'owner', branchId: defaultBranchId });
    console.log(`Created centre administrator: ${email}`);
  }

  const count = await Test.countDocuments();
  if (count === 0) {
    await Test.insertMany([
      { code: 'CBC', name: 'Complete Blood Count', department: 'Haematology', sampleType: 'EDTA blood', turnaroundHours: 6, price: 350 },
      { code: 'FBS', name: 'Fasting Blood Sugar', department: 'Biochemistry', sampleType: 'Fluoride plasma', turnaroundHours: 4, price: 120 },
      { code: 'LFT', name: 'Liver Function Test', department: 'Biochemistry', sampleType: 'Serum', turnaroundHours: 8, price: 650 },
      { code: 'LIPID', name: 'Lipid Profile', department: 'Biochemistry', sampleType: 'Serum', turnaroundHours: 8, price: 550 },
      { code: 'TSH', name: 'Thyroid Stimulating Hormone', department: 'Immunology', sampleType: 'Serum', turnaroundHours: 24, price: 400 }
    ]);
    console.log('Added starter test catalog');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
