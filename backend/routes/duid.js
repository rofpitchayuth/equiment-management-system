const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all DUID sites
router.get('/', authMiddleware, (req, res) => {
    const sites = db.prepare('SELECT * FROM duid_sites ORDER BY duid').all();
    res.json({ sites });
});

// Get specific DUID details
router.get('/:duid', authMiddleware, (req, res) => {
    const { duid } = req.params;

    const site = db.prepare('SELECT * FROM duid_sites WHERE duid = ?').get(duid);

    if (!site) {
        return res.status(404).json({ error: 'DUID not found' });
    }

    res.json({ site });
});

// Get equipment for specific DUID
router.get('/:duid/equipment', authMiddleware, (req, res) => {
    const { duid } = req.params;

    const site = db.prepare('SELECT id FROM duid_sites WHERE duid = ?').get(duid);

    if (!site) {
        return res.status(404).json({ error: 'DUID not found' });
    }

    const equipment = db.prepare(`
    SELECT 
      eq.*,
      po.item_code,
      po.item_description,
      po.po_no,
      po.po_item,
      po.asset_group,
      es.match_status,
      es.match_note,
      es.actual_sn,
      es.checked_by_field
    FROM equipment_quota eq
    JOIN purchase_orders po ON eq.po_id = po.id
    LEFT JOIN equipment_status es ON es.duid_id = eq.duid_id AND es.po_id = eq.po_id
    WHERE eq.duid_id = ?
    ORDER BY po.asset_group, po.item_description
  `).all(site.id);

    res.json({ equipment });
});

// Field user checks equipment
router.post('/:duid/check', authMiddleware, (req, res) => {
    const { duid } = req.params;
    const { equipment_checks } = req.body; // Array of { po_id, serial_number, present }

    const site = db.prepare('SELECT id FROM duid_sites WHERE duid = ?').get(duid);

    if (!site) {
        return res.status(404).json({ error: 'DUID not found' });
    }

    const updateStmt = db.prepare(`
    UPDATE equipment_status 
    SET checked_by_field = ?, checked_at = CURRENT_TIMESTAMP, remark = ?
    WHERE duid_id = ? AND po_id = ? AND serial_number = ?
  `);

    const insertStmt = db.prepare(`
    INSERT INTO equipment_status (duid_id, po_id, serial_number, checked_by_field, checked_at, remark)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
  `);

    for (const check of equipment_checks) {
        const existing = db.prepare('SELECT id FROM equipment_status WHERE duid_id = ? AND po_id = ? AND serial_number = ?')
            .get(site.id, check.po_id, check.serial_number);

        if (existing) {
            updateStmt.run(check.present ? 1 : 0, check.remark || null, site.id, check.po_id, check.serial_number);
        } else {
            insertStmt.run(site.id, check.po_id, check.serial_number, check.present ? 1 : 0, check.remark || null);
        }
    }

    res.json({ success: true, message: 'Equipment check saved' });
});

module.exports = router;
