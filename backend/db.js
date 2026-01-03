const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'database.sqlite');

let db = null;
let SQL = null;
let isInitialized = false;

// Initialize the database
async function initDatabase() {
    if (isInitialized) return db;

    SQL = await initSqlJs();

    // Load existing database if it exists
    if (fs.existsSync(dbPath)) {
        const buffer = fs.readFileSync(dbPath);
        db = new SQL.Database(buffer);
    } else {
        db = new SQL.Database();
    }

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    isInitialized = true;
    return db;
}

// Save database to file
function saveDatabase() {
    if (db) {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
    }
}

// Wrapper to provide better-sqlite3-like API
const dbWrapper = {
    prepare: (sql) => {
        if (!isInitialized) {
            throw new Error('Database not initialized. Call db.init first.');
        }
        return {
            run: (...params) => {
                try {
                    db.run(sql, params);
                    saveDatabase();
                    return { changes: db.getRowsModified() };
                } catch (error) {
                    throw error;
                }
            },
            get: (...params) => {
                try {
                    const stmt = db.prepare(sql);
                    stmt.bind(params);
                    const result = stmt.step() ? stmt.getAsObject() : undefined;
                    stmt.free();
                    return result;
                } catch (error) {
                    throw error;
                }
            },
            all: (...params) => {
                try {
                    const stmt = db.prepare(sql);
                    stmt.bind(params);
                    const results = [];
                    while (stmt.step()) {
                        results.push(stmt.getAsObject());
                    }
                    stmt.free();
                    return results;
                } catch (error) {
                    throw error;
                }
            }
        };
    },
    exec: (sql) => {
        if (!isInitialized) {
            throw new Error('Database not initialized. Call db.init first.');
        }
        db.run(sql);
        saveDatabase();
    },
    pragma: (pragma) => {
        if (!isInitialized) {
            throw new Error('Database not initialized. Call db.init first.');
        }
        db.run(`PRAGMA ${pragma}`);
    },
    close: () => {
        saveDatabase();
        if (db) {
            db.close();
        }
    },
    init: initDatabase(),
    saveDatabase: saveDatabase
};

module.exports = dbWrapper;
