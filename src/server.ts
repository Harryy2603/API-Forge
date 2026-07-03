import express, { Application, Request, Response } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { connectDB } from './config/db';
import './config/redis';
import { standardLimiter } from './shared/middlewares/rateLimiter';

import aiRoutes from './modules/ai/ai.routes';
import mockRoutes from './modules/mock/mock.routes';
import authRoutes from './modules/auth/auth.routes';

// Load env vars
dotenv.config();

// Initialize app
const app: Application = express();

// Connect to Database
connectDB();

// Global Middlewares
app.use(helmet()); // Security headers
app.use(cors({
  origin: 'https://api-forge-ui.onrender.com',
  credentials: true,
}));
app.use(express.json()); // Parse JSON payloads
app.use(morgan('dev')); // HTTP request logging

app.use('/api', standardLimiter);

// Health Check Route (Temporary, until Gateway is built)
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'success', message: 'API Forge is running!' });
});

// Mount Module Routes
app.use('/api/ai', aiRoutes);
app.use('/api/mock', mockRoutes);
app.use('/api/auth', authRoutes);

// Start server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`[Server] Running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});