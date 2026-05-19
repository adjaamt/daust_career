const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');
require('dotenv').config();

const { testConnection, sequelize } = require('./config/db');
const { syncDatabase } = require('./models');

// Import routes
const authRoutes = require('./routes/auth.routes');
const applicationRoutes = require('./routes/application.routes');
const placementRoutes = require('./routes/placement.routes');
const trackingRoutes = require('./routes/tracking.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Swagger UI Route Configuration
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Static files (for potential PDF resume downloads, etc.)
app.use('/uploads', express.static('uploads'));

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/placements', placementRoutes);
app.use('/api/tracking', trackingRoutes);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date() });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Global Error Handler]', err);
  res.status(err.status || 500).json({
    error: true,
    message: err.message || 'An internal server error occurred.',
    code: err.code || 'SERVER_ERROR'
  });
});

// Start server
const startServer = async () => {
  try {
    // 1. Authenticate with the configured database
    await testConnection();

    // 2. Synchronize DB models (force: false preserves data on reboot)
    await syncDatabase(false);

    // 3. Listen on port
    app.listen(PORT, () => {
      console.log(`🚀  V2 Backend Server listening at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌  Failed to initialize backend server:', error);
    process.exit(1);
  }
};

startServer();
