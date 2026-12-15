import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errors.js';
import authRoutes from './modules/auth/routes.js';
import patientRoutes from './modules/patients/routes.js';
import testRoutes from './modules/tests/routes.js';
import orderRoutes from './modules/orders/routes.js';
import dashboardRoutes from './modules/dashboard/routes.js';
import staffRoutes from './modules/staff/routes.js';
import resultRoutes from './modules/results/routes.js';
import reportRoutes from './modules/reports/routes.js';
import qualityRoutes from './modules/quality/routes.js';
import billingRoutes from './modules/billing/routes.js';
import auditRoutes from './modules/audit/routes.js';
import { defaultBranchId } from './config/branch.js';

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', branchId: defaultBranchId }));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.use('/api/auth', authRoutes);
app.use('/api/patients', authenticate, patientRoutes);
app.use('/api/tests', authenticate, testRoutes);
app.use('/api/orders', authenticate, orderRoutes);
app.use('/api/results', authenticate, resultRoutes);
app.use('/api/reports', authenticate, reportRoutes);
app.use('/api/quality', authenticate, qualityRoutes);
app.use('/api/billing', authenticate, billingRoutes);
app.use('/api/audit', authenticate, auditRoutes);
app.use('/api/dashboard', authenticate, dashboardRoutes);
app.use('/api/staff', authenticate, staffRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
