const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get overall summary
router.get('/summary', authMiddleware, (req, res) => {
    const totalDUIDs = db.prepare('SELECT COUNT(*) as count FROM duid_sites').get();
    const totalEquipment = db.prepare('SELECT COUNT(*) as count FROM equipment_quota').get();
    const pendingChecks = db.prepare(`
    SELECT COUNT(*) as count FROM equipment_status WHERE checked_by_field = 0
  `).get();
    const discrepancies = db.prepare(`
    SELECT COUNT(*) as count FROM equipment_status 
    WHERE match_status IN ('AUTO-SWAP', 'NOT_FOUND', 'ISC_ONLY')
  `).get();

    const matchStats = db.prepare(`
    SELECT 
      match_status,
      COUNT(*) as count
    FROM equipment_status
    GROUP BY match_status
  `).all();

    res.json({
        total_duids: totalDUIDs.count,
        total_equipment: totalEquipment.count,
        pending_checks: pendingChecks.count,
        discrepancies: discrepancies.count,
        match_statistics: matchStats
    });
});

// Get all discrepancies
router.get('/discrepancies', authMiddleware, (req, res) => {
    const discrepancies = db.prepare(`
    SELECT 
      es.*,
      ds.duid,
      ds.site_name,
      ds.node_name,
      po.item_code,
      po.item_description,
      po.po_no
    FROM equipment_status es
    JOIN duid_sites ds ON es.duid_id = ds.id
    JOIN purchase_orders po ON es.po_id = po.id
    WHERE es.match_status IN ('AUTO-SWAP', 'NOT_FOUND', 'ISC_ONLY')
    ORDER BY es.match_status, ds.duid
  `).all();

    res.json({ discrepancies });
});

module.exports = router;
