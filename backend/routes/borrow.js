const express = require('express');
const db = require('../db');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Get borrowing recommendations for item shortage
router.get('/recommendations/:duid/:itemCode', authMiddleware, (req, res) => {
    const { duid, itemCode } = req.params;

    const site = db.prepare('SELECT id FROM duid_sites WHERE duid = ?').get(duid);

    if (!site) {
        return res.status(404).json({ error: 'DUID not found' });
    }

    // Get current quota status
    const currentQuota = db.prepare(`
    SELECT eq.*, po.item_description, po.po_no
    FROM equipment_quota eq
    JOIN purchase_orders po ON eq.po_id = po.id
    WHERE eq.duid_id = ? AND po.item_code = ?
  `).get(site.id, itemCode);

    if (!currentQuota) {
        return res.status(404).json({ error: 'Item not found in quota' });
    }

    const shortage = currentQuota.quantity_used - currentQuota.quantity_allocated;

    if (shortage <= 0) {
        return res.json({
            needed: 0,
            shortage: 0,
            recommendations: [],
            message: 'No shortage detected'
        });
    }

    // Find available POs with same item
    const availablePOs = db.prepare(`
    SELECT 
      po.id,
      po.po_no,
      po.po_item,
      po.item_description,
      eq.quantity_available,
      ds.duid
    FROM equipment_quota eq
    JOIN purchase_orders po ON eq.po_id = po.id
    JOIN duid_sites ds ON eq.duid_id = ds.id
    WHERE po.item_code = ? AND eq.quantity_available > 0
    ORDER BY eq.quantity_available DESC
  `).all(itemCode);

    const recommendations = [];
    let remaining = shortage;

    for (const po of availablePOs) {
        if (remaining <= 0) break;

        const canBorrow = Math.min(po.quantity_available, remaining);
        recommendations.push({
            po_id: po.id,
            po_no: po.po_no,
            po_item: po.po_item,
            from_duid: po.duid,
            available: po.quantity_available,
            recommended: canBorrow
        });

        remaining -= canBorrow;
    }

    res.json({
        needed: shortage,
        shortage: shortage,
        can_fulfill: remaining === 0,
        remaining_shortage: remaining,
        recommendations
    });
});

// Create borrowing request
router.post('/request', authMiddleware, (req, res) => {
    const { from_po_id, to_duid, item_code, quantity } = req.body;

    const toDuidRow = db.prepare('SELECT id FROM duid_sites WHERE duid = ?').get(to_duid);

    if (!toDuidRow) {
        return res.status(404).json({ error: 'Destination DUID not found' });
    }

    const insert = db.prepare(`
    INSERT INTO borrowing_records (from_po_id, to_duid_id, item_code, quantity, status)
    VALUES (?, ?, ?, ?, 'pending')
  `);

    const result = insert.run(from_po_id, toDuidRow.id, item_code, quantity);

    res.json({
        success: true,
        borrowing_id: result.lastInsertRowid,
        message: 'Borrowing request created'
    });
});

// Approve borrowing (admin only)
router.patch('/:id/approve', authMiddleware, adminOnly, (req, res) => {
    const { id } = req.params;

    const borrowing = db.prepare('SELECT * FROM borrowing_records WHERE id = ?').get(id);

    if (!borrowing) {
        return res.status(404).json({ error: 'Borrowing record not found' });
    }

    // Update borrowing status
    db.prepare(`
    UPDATE borrowing_records 
    SET status = 'approved', approved_by = ?, approved_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(req.user.id, id);

    // Update equipment quota (decrease from source)
    db.prepare(`
    UPDATE equipment_quota 
    SET quantity_available = quantity_available - ?
    WHERE po_id = (SELECT po_id FROM purchase_orders WHERE id = ?)
  `).run(borrowing.quantity, borrowing.from_po_id);

    res.json({ success: true, message: 'Borrowing approved' });
});

// Mark as returned
router.patch('/:id/return', authMiddleware, adminOnly, (req, res) => {
    const { id } = req.params;

    const borrowing = db.prepare('SELECT * FROM borrowing_records WHERE id = ?').get(id);

    if (!borrowing) {
        return res.status(404).json({ error: 'Borrowing record not found' });
    }

    // Update borrowing status
    db.prepare(`
    UPDATE borrowing_records 
    SET status = 'returned', returned_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);

    // Update equipment quota (return to source)
    db.prepare(`
    UPDATE equipment_quota 
    SET quantity_available = quantity_available + ?
    WHERE po_id = (SELECT po_id FROM purchase_orders WHERE id = ?)
  `).run(borrowing.quantity, borrowing.from_po_id);

    res.json({ success: true, message: 'Equipment returned' });
});

// Get all borrowing records
router.get('/all', authMiddleware, (req, res) => {
    const records = db.prepare(`
    SELECT 
      br.*,
      po.po_no,
      po.item_code,
      po.item_description,
      ds.duid as to_duid_name,
      u.username as approved_by_username
    FROM borrowing_records br
    JOIN purchase_orders po ON br.from_po_id = po.id
    JOIN duid_sites ds ON br.to_duid_id = ds.id
    LEFT JOIN users u ON br.approved_by = u.id
    ORDER BY br.id DESC
  `).all();

    res.json({ records });
});

module.exports = router;
