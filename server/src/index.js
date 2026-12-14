import './config/env.js';
import app from './app.js';
import { connectDatabase } from './config/db.js';

const port = Number(process.env.PORT) || 4000;
try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  }
  await connectDatabase();
  app.listen(port, () => console.log(`Kashmir Diagnostic Lab API listening on port ${port}`));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
