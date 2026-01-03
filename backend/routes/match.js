const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// SN Matching Algorithm (replicates VBA logic)
function matchSerialNumbers(duidId, duid, nodeName) {
    // Get expected equipment from quota
    const expectedEquipment = db.prepare(`
    SELECT 
      eq.*,
      po.item_code,
      po.item_description,
      po.asset_group
    FROM equipment_quota eq
    JOIN purchase_orders po ON eq.po_id = po.id
    WHERE eq.duid_id = ?
  `).all(duidId);

    const results = [];

    for (const item of expectedEquipment) {
        // Find in ISC
        const iscRecords = db.prepare(`
      SELECT serial_number FROM isc_records
      WHERE location_code = ? AND item_code = ?
    `).all(duid, item.item_code);

        // Find in Network
        const networkRecords = db.prepare(`
      SELECT ne_name, serial_number FROM network_data
      WHERE ne_name = ? AND pn_bom_code = ?
    `).all(nodeName, item.item_code);

        // Also search by description for flexible matching
        const networkByDesc = db.prepare(`
      SELECT ne_name, serial_number FROM network_data
      WHERE ne_name = ? AND (ne_type LIKE ? OR model LIKE ?)
    `).all(nodeName, `%${item.item_description}%`, `%${item.item_description}%`);

        const allNetworkRecords = [...networkRecords, ...networkByDesc];

        // Remove duplicates
        const uniqueNetwork = Array.from(new Map(allNetworkRecords.map(r => [r.serial_number, r])).values());

        // Determine status for each SN
        const iscSNs = iscRecords.map(r => r.serial_number);
        const networkSNs = uniqueNetwork.map(r => r.serial_number);

        if (iscSNs.length === 0 && networkSNs.length === 0) {
            // Not found anywhere
            results.push({
                duid_id: duidId,
                po_id: item.po_id,
                item_code: item.item_code,
                item_description: item.item_description,
                expected_sn: null,
                actual_sn: null,
                match_status: 'NOT_FOUND',
                match_note: 'No records found in ISC or Network'
            });
        } else {
            // Process each SN
            const allSNs = new Set([...iscSNs, ...networkSNs]);

            for (const sn of allSNs) {
                const inISC = iscSNs.includes(sn);
                const networkRecord = uniqueNetwork.find(r => r.serial_number === sn);
                const inNetwork = !!networkRecord;

                let status, note;

                if (inISC && inNetwork) {
                    // Check if at correct location
                    if (networkRecord.ne_name === nodeName) {
                        status = 'MATCH';
                        note = 'Confirmed by ISC & Network';
                    } else {
                        status = 'AUTO-SWAP';
                        note = `Found at ${networkRecord.ne_name} (Expected ${nodeName})`;
                    }
                } else if (inNetwork) {
                    if (networkRecord.ne_name === nodeName) {
                        status = 'MATCH';
                        note = 'Found in Network (ISC missing)';
                    } else {
                        status = 'AUTO-SWAP';
                        note = `Found at ${networkRecord.ne_name} (Expected ${nodeName})`;
                    }
                } else if (inISC) {
                    // Check if SN exists anywhere in network
                    const snInOtherNode = db.prepare(`
            SELECT ne_name FROM network_data WHERE serial_number = ?
          `).get(sn);

                    if (snInOtherNode) {
                        status = 'AUTO-SWAP';
                        note = `Found at ${snInOtherNode.ne_name} (Expected ${nodeName})`;
                    } else {
                        status = 'ISC_ONLY';
                        note = 'SN not found in Network';
                    }
                }

                results.push({
                    duid_id: duidId,
                    po_id: item.po_id,
                    item_code: item.item_code,
                    item_description: item.item_description,
                    expected_sn: inISC ? sn : null,
                    actual_sn: inNetwork ? sn : null,
                    match_status: status,
                    match_note: note
                });
            }
        }
    }

    return results;
}

// Run SN validation for specific DUID
router.post('/validate', authMiddleware, (req, res) => {
    const { duid } = req.body;

    const site = db.prepare('SELECT * FROM duid_sites WHERE duid = ?').get(duid);

    if (!site) {
        return res.status(404).json({ error: 'DUID not found' });
    }

    // Delete existing status records for this DUID
    db.prepare('DELETE FROM equipment_status WHERE duid_id = ?').run(site.id);

    // Run matching
    const results = matchSerialNumbers(site.id, site.duid, site.node_name);

    // Insert results
    const insertStmt = db.prepare(`
    INSERT INTO equipment_status 
    (duid_id, po_id, expected_sn, actual_sn, match_status, match_note)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

    for (const result of results) {
        insertStmt.run(
            result.duid_id,
            result.po_id,
            result.expected_sn,
            result.actual_sn,
            result.match_status,
            result.match_note
        );
    }

    res.json({
        success: true,
        message: 'SN validation completed',
        results_count: results.length
    });
});

// Get matching status for DUID
router.get('/status/:duid', authMiddleware, (req, res) => {
    const { duid } = req.params;

    const site = db.prepare('SELECT id FROM duid_sites WHERE duid = ?').get(duid);

    if (!site) {
        return res.status(404).json({ error: 'DUID not found' });
    }

    const status = db.prepare(`
    SELECT 
      es.*,
      po.item_code,
      po.item_description,
      po.po_no,
      po.asset_group
    FROM equipment_status es
    JOIN purchase_orders po ON es.po_id = po.id
    WHERE es.duid_id = ?
    ORDER BY es.match_status DESC, po.item_description
  `).all(site.id);

    res.json({ status });
});

module.exports = router;
