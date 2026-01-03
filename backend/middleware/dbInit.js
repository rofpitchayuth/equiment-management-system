// Middleware to ensure database is initialized before handling requests
async function ensureDbInitialized(req, res, next) {
    const db = require('../db');
    try {
        await db.init;
        next();
    } catch (error) {
        console.error('Database initialization error:', error);
        res.status(500).json({ error: 'Database not ready' });
    }
}

module.exports = ensureDbInitialized;
