import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import healthRouter from './src/routes/health.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use('/api', healthRouter);

export default app;