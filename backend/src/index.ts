import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { initializeDatabase } from './database/db';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import postRoutes from './routes/posts';
import subscriptionRoutes from './routes/subscriptions';
import tipRoutes from './routes/tips';
import socialConnectionsRoutes from './routes/socialConnections';
import contentRoutes from './routes/content';
import contentIdeasRoutes from './routes/contentIdeas';
import remindersRoutes from './routes/reminders';
import analyticsRoutes from './routes/analytics';
import sponsorshipsRoutes from './routes/sponsorships';
import adminRoutes from './routes/admin';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize database
initializeDatabase();

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'InfluenceHub API is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/tips', tipRoutes);
app.use('/api/social-connections', socialConnectionsRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/content-ideas', contentIdeasRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/sponsorships', sponsorshipsRoutes);
app.use('/api/admin', adminRoutes);

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`
  🚀 InfluenceHub API Server is running!

  📍 URL: http://localhost:${PORT}
  🏥 Health: http://localhost:${PORT}/health
  📚 API: http://localhost:${PORT}/api

  Environment: ${process.env.NODE_ENV || 'development'}
  `);
});

export default app;
