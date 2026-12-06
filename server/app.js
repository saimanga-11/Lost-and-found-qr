import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import authRouter from './src/routes/auth.js';
import healthRouter from './src/routes/health.js';
import itemsRouter from './src/routes/items.js';
import publicRouter from './src/routes/public.js';
import reportsRouter from './src/routes/reports.js';
import { uploadsDir } from './src/utils/photoStorage.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use('/uploads', (request, response, next) => {
  response.set('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(uploadsDir));
app.use(express.json({ limit: '10kb' }));
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/items', itemsRouter);
app.use('/api/public', publicRouter);
app.use('/api/reports', reportsRouter);

export default app;
