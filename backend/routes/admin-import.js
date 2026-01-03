const express = require('express');
const multer = require('multer');
const xlsx = require('xlsx');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Configure multer for memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Admin-only middleware
const adminOnly = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
};

// Helper function to parse Excel file
function parseExcelFile(buffer) {
    try {
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(sheet);
        return { success: true, data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Validate ISC data structure
function validateISCData(data) {
    const requiredFields = ['project_code', 'contract_no', 'location_code', 'item_code', 'item_description', 'serial_number', 'transaction_date'];
    const errors = [];

    data.forEach((row, index) => {
        const missingFields = requiredFields.filter(field => !row[field]);
        if (missingFields.length > 0) {
            errors.push(`Row ${index + 2}: Missing fields: ${missingFields.join(', ')}`);
        }
    });

    return { valid: errors.length === 0, errors };
}

// Validate Network data structure
function validateNetworkData(data) {
    const requiredFields = ['source_type', 'ne_name', 'equipment_name', 'pn_bom_code', 'serial_number'];
    const validSourceTypes = ['card', 'subcard', 'frame', 'ne', 'router'];
    const errors = [];

    data.forEach((row, index) => {
        const missingFields = requiredFields.filter(field => !row[field]);
        if (missingFields.length > 0) {
            errors.push(`Row ${index + 2}: Missing fields: ${missingFields.join(', ')}`);
        }
        if (row.source_type && !validSourceTypes.includes(row.source_type)) {
            errors.push(`Row ${index + 2}: Invalid source_type "${row.source_type}". Must be one of: ${validSourceTypes.join(', ')}`);
        }
    });

    return { valid: errors.length === 0, errors };
}

// Preview Excel data before import
router.post('/preview', authMiddleware, adminOnly, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const { dataType } = req.body; // 'isc' or 'network'

    const parseResult = parseExcelFile(req.file.buffer);
    if (!parseResult.success) {
        return res.status(400).json({ error: 'Failed to parse Excel file', details: parseResult.error });
    }

    const data = parseResult.data;

    if (data.length === 0) {
        return res.status(400).json({ error: 'Excel file is empty' });
    }

    // Validate data structure
    let validation;
    if (dataType === 'isc') {
        validation = validateISCData(data);
    } else if (dataType === 'network') {
        validation = validateNetworkData(data);
    } else {
        return res.status(400).json({ error: 'Invalid dataType. Must be "isc" or "network"' });
    }

    res.json({
        success: true,
        rowCount: data.length,
        preview: data.slice(0, 10), // First 10 rows
        validation: validation,
        columns: Object.keys(data[0])
    });
});

// Import ISC data
router.post('/import/isc', authMiddleware, adminOnly, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const { importMode } = req.body; // 'replace' or 'append'

    const parseResult = parseExcelFile(req.file.buffer);
    if (!parseResult.success) {
        return res.status(400).json({ error: 'Failed to parse Excel file', details: parseResult.error });
    }

    const data = parseResult.data;
    const validation = validateISCData(data);

    if (!validation.valid) {
        return res.status(400).json({
            error: 'Data validation failed',
            validationErrors: validation.errors
        });
    }

    try {
        // If replace mode, clear existing data
        if (importMode === 'replace') {
            db.prepare('DELETE FROM isc_records').run();
        }

        // Insert new data
        const insertStmt = db.prepare(`
      INSERT INTO isc_records (project_code, contract_no, location_code, item_code, item_description, serial_number, transaction_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

        let insertedCount = 0;
        let skippedCount = 0;

        for (const row of data) {
            try {
                // In append mode, check if record already exists
                if (importMode === 'append') {
                    const existing = db.prepare(`
            SELECT id FROM isc_records 
            WHERE serial_number = ? AND item_code = ? AND location_code = ?
          `).get(row.serial_number, row.item_code, row.location_code);

                    if (existing) {
                        // Update existing record
                        db.prepare(`
              UPDATE isc_records 
              SET project_code = ?, contract_no = ?, item_description = ?, transaction_date = ?
              WHERE id = ?
            `).run(row.project_code, row.contract_no, row.item_description, row.transaction_date, existing.id);
                        skippedCount++;
                        continue;
                    }
                }

                insertStmt.run(
                    row.project_code,
                    row.contract_no,
                    row.location_code,
                    row.item_code,
                    row.item_description,
                    row.serial_number,
                    row.transaction_date
                );
                insertedCount++;
            } catch (error) {
                console.error('Error inserting ISC record:', error);
            }
        }

        res.json({
            success: true,
            message: `ISC data imported successfully`,
            importMode,
            insertedCount,
            skippedCount,
            totalRows: data.length
        });
    } catch (error) {
        console.error('Error importing ISC data:', error);
        res.status(500).json({ error: 'Failed to import ISC data' });
    }
});

// Import Network data
router.post('/import/network', authMiddleware, adminOnly, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const { importMode } = req.body; // 'replace' or 'append'

    const parseResult = parseExcelFile(req.file.buffer);
    if (!parseResult.success) {
        return res.status(400).json({ error: 'Failed to parse Excel file', details: parseResult.error });
    }

    const data = parseResult.data;
    const validation = validateNetworkData(data);

    if (!validation.valid) {
        return res.status(400).json({
            error: 'Data validation failed',
            validationErrors: validation.errors
        });
    }

    try {
        // If replace mode, clear existing data
        if (importMode === 'replace') {
            db.prepare('DELETE FROM network_data').run();
        }

        // Insert new data
        const insertStmt = db.prepare(`
      INSERT INTO network_data (source_type, ne_name, equipment_name, pn_bom_code, serial_number, vendor_pn, model, ne_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

        let insertedCount = 0;
        let skippedCount = 0;

        for (const row of data) {
            try {
                // In append mode, check if record already exists
                if (importMode === 'append') {
                    const existing = db.prepare(`
            SELECT id FROM network_data 
            WHERE serial_number = ? AND ne_name = ?
          `).get(row.serial_number, row.ne_name);

                    if (existing) {
                        // Update existing record
                        db.prepare(`
              UPDATE network_data 
              SET source_type = ?, equipment_name = ?, pn_bom_code = ?, vendor_pn = ?, model = ?, ne_type = ?
              WHERE id = ?
            `).run(
                            row.source_type,
                            row.equipment_name,
                            row.pn_bom_code,
                            row.vendor_pn || null,
                            row.model || null,
                            row.ne_type || null,
                            existing.id
                        );
                        skippedCount++;
                        continue;
                    }
                }

                insertStmt.run(
                    row.source_type,
                    row.ne_name,
                    row.equipment_name,
                    row.pn_bom_code,
                    row.serial_number,
                    row.vendor_pn || null,
                    row.model || null,
                    row.ne_type || null
                );
                insertedCount++;
            } catch (error) {
                console.error('Error inserting Network record:', error);
            }
        }

        res.json({
            success: true,
            message: `Network data imported successfully`,
            importMode,
            insertedCount,
            skippedCount,
            totalRows: data.length
        });
    } catch (error) {
        console.error('Error importing Network data:', error);
        res.status(500).json({ error: 'Failed to import Network data' });
    }
});

// Clear ISC data
router.delete('/clear/isc', authMiddleware, adminOnly, (req, res) => {
    try {
        const result = db.prepare('DELETE FROM isc_records').run();
        res.json({
            success: true,
            message: 'All ISC records cleared',
            deletedCount: result.changes
        });
    } catch (error) {
        console.error('Error clearing ISC data:', error);
        res.status(500).json({ error: 'Failed to clear ISC data' });
    }
});

// Clear Network data
router.delete('/clear/network', authMiddleware, adminOnly, (req, res) => {
    try {
        const result = db.prepare('DELETE FROM network_data').run();
        res.json({
            success: true,
            message: 'All Network records cleared',
            deletedCount: result.changes
        });
    } catch (error) {
        console.error('Error clearing Network data:', error);
        res.status(500).json({ error: 'Failed to clear Network data' });
    }
});

// Get data counts
router.get('/stats', authMiddleware, adminOnly, (req, res) => {
    try {
        const iscCount = db.prepare('SELECT COUNT(*) as count FROM isc_records').get();
        const networkCount = db.prepare('SELECT COUNT(*) as count FROM network_data').get();

        res.json({
            isc_records: iscCount.count,
            network_records: networkCount.count
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

module.exports = router;
