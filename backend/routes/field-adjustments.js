const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Submit a new quantity adjustment request (Field users only)
router.post('/submit', authMiddleware, (req, res) => {
    if (req.user.role !== 'field_user') {
        return res.status(403).json({ error: 'Only field users can submit adjustment requests' });
    }

    const { duid_id, po_id, item_code, item_description, po_quantity, field_quantity, reason } = req.body;

    if (!duid_id || !po_id || !item_code || po_quantity === undefined || field_quantity === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const quantity_difference = field_quantity - po_quantity;

    try {
        const result = db.prepare(`
      INSERT INTO field_quantity_adjustments 
      (duid_id, po_id, item_code, item_description, po_quantity, field_quantity, quantity_difference, reason, requested_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(duid_id, po_id, item_code, item_description, po_quantity, field_quantity, quantity_difference, reason || null, req.user.id);

        res.json({
            success: true,
            message: 'Quantity adjustment request submitted successfully',
            adjustment_id: result.lastInsertRowid
        });
    } catch (error) {
        console.error('Error submitting adjustment:', error);
        res.status(500).json({ error: 'Failed to submit adjustment request' });
    }
});

// Get all adjustment requests (Admin)
router.get('/all', authMiddleware, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only admins can view all requests' });
    }

    const { status } = req.query;

    try {
        let query = `
      SELECT 
        fqa.*,
        ds.duid,
        ds.site_name,
        ds.node_name,
        po.po_no,
        po.asset_group,
        u.username as requested_by_username,
        ra.username as reviewed_by_username
      FROM field_quantity_adjustments fqa
      JOIN duid_sites ds ON fqa.duid_id = ds.id
      JOIN purchase_orders po ON fqa.po_id = po.id
      JOIN users u ON fqa.requested_by = u.id
      LEFT JOIN users ra ON fqa.reviewed_by = ra.id
    `;

        const params = [];
        if (status) {
            query += ' WHERE fqa.status = ?';
            params.push(status);
        }

        query += ' ORDER BY fqa.requested_at DESC';

        const adjustments = db.prepare(query).all(...params);

        res.json({ adjustments });
    } catch (error) {
        console.error('Error fetching adjustments:', error);
        res.status(500).json({ error: 'Failed to fetch adjustments' });
    }
});

// Get my adjustment requests (Field users)
router.get('/my-requests', authMiddleware, (req, res) => {
    try {
        const adjustments = db.prepare(`
      SELECT 
        fqa.*,
        ds.duid,
        ds.site_name,
        ds.node_name,
        po.po_no,
        po.asset_group,
        ra.username as reviewed_by_username
      FROM field_quantity_adjustments fqa
      JOIN duid_sites ds ON fqa.duid_id = ds.id
      JOIN purchase_orders po ON fqa.po_id = po.id
      LEFT JOIN users ra ON fqa.reviewed_by = ra.id
      WHERE fqa.requested_by = ?
      ORDER BY fqa.requested_at DESC
    `).all(req.user.id);

        res.json({ adjustments });
    } catch (error) {
        console.error('Error fetching user requests:', error);
        res.status(500).json({ error: 'Failed to fetch your requests' });
    }
});

// Review (approve/reject) an adjustment request (Admin only)
router.put('/:id/review', authMiddleware, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only admins can review adjustment requests' });
    }

    const { id } = req.params;
    const { status, admin_notes } = req.body;

    if (!status || !['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status. Must be "approved" or "rejected"' });
    }

    try {
        // Get the adjustment details
        const adjustment = db.prepare(`
      SELECT * FROM field_quantity_adjustments WHERE id = ?
    `).get(id);

        if (!adjustment) {
            return res.status(404).json({ error: 'Adjustment request not found' });
        }

        if (adjustment.status !== 'pending') {
            return res.status(400).json({ error: 'This request has already been reviewed' });
        }

        // Update the adjustment status
        db.prepare(`
      UPDATE field_quantity_adjustments 
      SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, admin_notes = ?
      WHERE id = ?
    `).run(status, req.user.id, admin_notes || null, id);

        // If approved, update the equipment quota
        if (status === 'approved') {
            // Get current quota
            const quota = db.prepare(`
        SELECT * FROM equipment_quota 
        WHERE duid_id = ? AND po_id = ?
      `).get(adjustment.duid_id, adjustment.po_id);

            if (quota) {
                // Update the allocated quantity to match field findings
                const new_allocated = adjustment.field_quantity;
                const new_available = new_allocated - quota.quantity_used;

                db.prepare(`
          UPDATE equipment_quota 
          SET quantity_allocated = ?, quantity_available = ?
          WHERE duid_id = ? AND po_id = ?
        `).run(new_allocated, new_available, adjustment.duid_id, adjustment.po_id);
            }
        }

        res.json({
            success: true,
            message: `Adjustment request ${status} successfully`
        });
    } catch (error) {
        console.error('Error reviewing adjustment:', error);
        res.status(500).json({ error: 'Failed to review adjustment request' });
    }
});

// Get adjustment history for a specific DUID
router.get('/history/:duidId', authMiddleware, (req, res) => {
    const { duidId } = req.params;

    try {
        const adjustments = db.prepare(`
      SELECT 
        fqa.*,
        po.po_no,
        po.item_description,
        po.asset_group,
        u.username as requested_by_username,
        ra.username as reviewed_by_username
      FROM field_quantity_adjustments fqa
      JOIN purchase_orders po ON fqa.po_id = po.id
      JOIN users u ON fqa.requested_by = u.id
      LEFT JOIN users ra ON fqa.reviewed_by = ra.id
      WHERE fqa.duid_id = ?
      ORDER BY fqa.requested_at DESC
    `).all(duidId);

        res.json({ adjustments });
    } catch (error) {
        console.error('Error fetching adjustment history:', error);
        res.status(500).json({ error: 'Failed to fetch adjustment history' });
    }
});

module.exports = router;
