
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import testRoutes from './routes/testRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import publicTourRoutes from './routes/publicTourRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import customerReviewRoutes from './routes/customerReviewRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import customerPaymentRoutes from './routes/customerPaymentRoutes.js';
import { authenticate } from './middleware/authMiddleware.js';
import { apiNotFound, errorHandler } from './middleware/errorMiddleware.js';
import { validateJwtExpiresIn } from './utils/auth.js';
import { createAuthRateLimiters } from './middleware/authRateLimit.js';
import db from './config/db.js';
import { getRuntimeConfig, validateDatabaseEnvironment } from './config/runtimeConfig.js';

dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured before starting the API.');
}
validateJwtExpiresIn();
const authRateLimiters = createAuthRateLimiters();
const runtimeConfig = getRuntimeConfig();
validateDatabaseEnvironment();

const app = express();

app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (!origin || runtimeConfig.allowedOrigins.has(origin)) return next();
  return res.status(403).json({ success: false, message: 'Origin is not allowed.' });
});
app.use(cors({
  origin: (origin, callback) => callback(null, Boolean(origin && runtimeConfig.allowedOrigins.has(origin)))
}));
app.use(express.json());

// Keep the read-only connectivity check available only in non-production environments.
if (process.env.NODE_ENV?.toLowerCase() !== 'production') {
  app.use('/api', testRoutes);
}
app.use('/api/auth', createAuthRouter(authRateLimiters));
app.use('/api', publicTourRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/reviews', customerReviewRoutes);
app.use('/api/customer', customerPaymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff', staffRoutes);
app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ success: true, user: req.user });
});

app.use('/api', apiNotFound);

// Home route
app.get('/', (req, res) => {
  res.json({
    message: 'MountainMate API is running'
  });
});

app.use(errorHandler);

const formatAddress = (address) => {
  if (typeof address === 'string') return address;
  const host = address.address.includes(':') ? `[${address.address}]` : address.address;
  return `http://${host}:${address.port}`;
};

const startServer = async () => {
  try {
    await db.execute('SELECT 1 AS ready');
  } catch {
    console.error('Database readiness check failed. Verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, and that MySQL is reachable. The API did not start.');
    await db.end().catch(() => {});
    process.exitCode = 1;
    return;
  }

  const server = app.listen(runtimeConfig.port, runtimeConfig.host);
  server.on('listening', () => {
    const address = server.address();
    console.log(`MountainMate API ready at ${formatAddress(address)}`);
  });
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Unable to start the API: configured port ${runtimeConfig.port} is already in use on ${runtimeConfig.host}. Set PORT or stop the process using that address.`);
    } else if (error.code === 'EACCES') {
      console.error(`Unable to start the API: permission denied for configured address ${runtimeConfig.host}:${runtimeConfig.port}.`);
    } else {
      console.error(`Unable to start the API (network error ${error.code || 'unknown'}).`);
    }
    process.exitCode = 1;
    db.end().catch(() => {});
  });
};

startServer();
