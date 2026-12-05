import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import authRouter from './src/routes/auth.js';
import healthRouter from './src/routes/health.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);

export default app;