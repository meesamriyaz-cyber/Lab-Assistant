import mongoose from 'mongoose';

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Copy the repository-root .env.example to .env and set MONGODB_URI.');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const topology = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!topology.setName && topology.msg !== 'isdbgrid') {
    await mongoose.disconnect();
    throw new Error('MongoDB transactions require a replica set or sharded cluster. Configure MongoDB as a replica set before starting the API.');
  }
  console.log('Connected to MongoDB');
}
