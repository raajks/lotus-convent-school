import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import directorRoutes from './routes/director.js';
import teacherRoutes from './routes/teacher.js';
import studentRoutes from './routes/student.js';
import notificationRoutes from './routes/notifications.js';
import systemControlRoutes, { handlePublicSystemStatus } from './routes/systemControl.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin, server-to-server, configured CLIENT_URLs, or Vercel preview deployments
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads directory for local disk uploads
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Healthcheck (does not force DB failure if merely checking API availability)
app.get('/api/health', async (_req, res) => {
  try {
    await connectDB();
    res.json({
      status: 'ok',
      db: 'connected',
      school: 'Lotus Convent School ERP API',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      db: 'disconnected',
      message: err.message,
    });
  }
});

// Ensure MongoDB is connected on serverless cold starts before hitting API routes
app.use('/api', async (_req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    return res.status(500).json({
      message: 'Database connection unavailable. Please verify MONGODB_URI and Atlas Network Access.',
      error: err.message,
    });
  }
});

// Public system status & Developer Control Console (never blocked by service locks)
app.get('/api/system/status', handlePublicSystemStatus);
app.use('/api/system-control', systemControlRoutes);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/director', directorRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/notifications', notificationRoutes);

// Global error handler (including Multer upload errors)
app.use((err, _req, res, _next) => {
  if (err) {
    return res.status(400).json({ message: err.message || 'Request failed.' });
  }
  return res.status(500).json({ message: 'Unexpected server error.' });
});

export default app;
