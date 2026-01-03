require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const duidRoutes = require('./routes/duid');
const matchRoutes = require('./routes/match');
const borrowRoutes = require('./routes/borrow');
const reportsRoutes = require('./routes/reports');
const fieldAdjustmentsRoutes = require('./routes/field-adjustments');
const adminImportRoutes = require('./routes/admin-import');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure database is initialized before handling any requests
const ensureDbInitialized = require('./middleware/dbInit');
app.use(ensureDbInitialized);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/duid', duidRoutes);
app.use('/api/match', matchRoutes);
app.use('/api/borrow', borrowRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/field-adjustments', fieldAdjustmentsRoutes);
app.use('/api/admin', adminImportRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Equipment Management System API' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server after database initialization
async function startServer() {
    const db = require('./db');
    await db.init;

    app.listen(PORT, () => {
        console.log(` Server running on http://localhost:${PORT}`);
        console.log(` API ready at http://localhost:${PORT}/api`);
    });
}

startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});

process.on('SIGINT', () => {
    console.log('\nShutting down gracefully...');
    const db = require('./db');
    db.close();
    console.log('Database closed');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\nShutting down gracefully...');
    const db = require('./db');
    db.close();
    console.log('Database closed');
    process.exit(0);
});