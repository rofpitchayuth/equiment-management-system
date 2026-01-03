const db = require('../db');

// Mock DUID Sites
const mockDUIDs = [
    {
        duid: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1',
        project: 'IPCORE',
        product: 'BGW',
        year: '2024',
        regions: 'BKK',
        site_code: 'SITE001',
        node_name: 'NODE01',
        work_scope: 'INSTALL',
        batch_of_delivery: 'BATCH1',
        rack_name: 'RACK-A01',
        site_name: 'Bangkok Central Office',
        location_id: 'LOC001',
        province: 'Bangkok'
    },
    {
        duid: 'IPCORE_BGW_2024_BKK_SITE002_NODE02_INSTALL_BATCH1',
        project: 'IPCORE',
        product: 'BGW',
        year: '2024',
        regions: 'BKK',
        site_code: 'SITE002',
        node_name: 'NODE02',
        work_scope: 'INSTALL',
        batch_of_delivery: 'BATCH1',
        rack_name: 'RACK-A02',
        site_name: 'Bangkok East Office',
        location_id: 'LOC002',
        province: 'Bangkok'
    },
    {
        duid: 'IPCORE_BGW_2024_CNX_SITE003_NODE03_UPGRADE_BATCH1',
        project: 'IPCORE',
        product: 'BGW',
        year: '2024',
        regions: 'CNX',
        site_code: 'SITE003',
        node_name: 'NODE03',
        work_scope: 'UPGRADE',
        batch_of_delivery: 'BATCH1',
        rack_name: 'RACK-B01',
        site_name: 'Chiang Mai Office',
        location_id: 'LOC003',
        province: 'Chiang Mai'
    }
];

// Mock Purchase Orders
const mockPOs = [
    { contract_no: 'CNT-2024-001', po_no: 'PO-001', po_item: '10', item_code: 'HW-ROUTER-X1', item_description: 'Cisco Router ASR 9000', unit_price: 150000, asset_code: 'AST-R001', asset_group: 'ROUTER' },
    { contract_no: 'CNT-2024-001', po_no: 'PO-001', po_item: '20', item_code: 'HW-SWITCH-S1', item_description: 'Catalyst 9500 Switch', unit_price: 80000, asset_code: 'AST-S001', asset_group: 'SWITCH' },
    { contract_no: 'CNT-2024-001', po_no: 'PO-001', po_item: '30', item_code: 'HW-CARD-C1', item_description: 'Line Card 100G', unit_price: 45000, asset_code: 'AST-C001', asset_group: 'CARD' },
    { contract_no: 'CNT-2024-002', po_no: 'PO-002', po_item: '10', item_code: 'HW-ROUTER-X1', item_description: 'Cisco Router ASR 9000', unit_price: 150000, asset_code: 'AST-R001', asset_group: 'ROUTER' },
    { contract_no: 'CNT-2024-002', po_no: 'PO-002', po_item: '20', item_code: 'HW-SWITCH-S1', item_description: 'Catalyst 9500 Switch', unit_price: 80000, asset_code: 'AST-S001', asset_group: 'SWITCH' },
    { contract_no: 'CNT-2024-003', po_no: 'PO-003', po_item: '10', item_code: 'HW-CARD-C1', item_description: 'Line Card 100G', unit_price: 45000, asset_code: 'AST-C001', asset_group: 'CARD' }
];

// Mock Equipment Quota
const mockQuotas = [
    { duid: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', po_no: 'PO-001', item_code: 'HW-ROUTER-X1', quantity_allocated: 2, quantity_used: 2, quantity_available: 0 },
    { duid: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', po_no: 'PO-001', item_code: 'HW-SWITCH-S1', quantity_allocated: 4, quantity_used: 4, quantity_available: 0 },
    { duid: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', po_no: 'PO-001', item_code: 'HW-CARD-C1', quantity_allocated: 8, quantity_used: 10, quantity_available: -2 },
    { duid: 'IPCORE_BGW_2024_BKK_SITE002_NODE02_INSTALL_BATCH1', po_no: 'PO-002', item_code: 'HW-ROUTER-X1', quantity_allocated: 3, quantity_used: 2, quantity_available: 1 },
    { duid: 'IPCORE_BGW_2024_BKK_SITE002_NODE02_INSTALL_BATCH1', po_no: 'PO-002', item_code: 'HW-SWITCH-S1', quantity_allocated: 5, quantity_used: 3, quantity_available: 2 },
    { duid: 'IPCORE_BGW_2024_CNX_SITE003_NODE03_UPGRADE_BATCH1', po_no: 'PO-003', item_code: 'HW-CARD-C1', quantity_allocated: 10, quantity_used: 5, quantity_available: 5 }
];

// Mock ISC Records
const mockISC = [
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-ROUTER-X1', item_description: 'Cisco Router ASR 9000', serial_number: 'SN-R001-001', transaction_date: '2024-01-15' },
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-ROUTER-X1', item_description: 'Cisco Router ASR 9000', serial_number: 'SN-R001-002', transaction_date: '2024-01-15' },
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-SWITCH-S1', item_description: 'Catalyst 9500 Switch', serial_number: 'SN-S001-001', transaction_date: '2024-01-16' },
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-SWITCH-S1', item_description: 'Catalyst 9500 Switch', serial_number: 'SN-S001-002', transaction_date: '2024-01-16' },
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-SWITCH-S1', item_description: 'Catalyst 9500 Switch', serial_number: 'SN-S001-003', transaction_date: '2024-01-16' },
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-SWITCH-S1', item_description: 'Catalyst 9500 Switch', serial_number: 'SN-S001-004', transaction_date: '2024-01-16' },
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-CARD-C1', item_description: 'Line Card 100G', serial_number: 'SN-C001-001', transaction_date: '2024-01-18' },
    { project_code: 'IPCORE', contract_no: 'CNT-2024-001', location_code: 'IPCORE_BGW_2024_BKK_SITE001_NODE01_INSTALL_BATCH1', item_code: 'HW-CARD-C1', item_description: 'Line Card 100G', serial_number: 'SN-C001-002', transaction_date: '2024-01-18' }
];

// Mock Network Data (simulating online equipment)
const mockNetwork = [
    { source_type: 'ne', ne_name: 'NODE01', equipment_name: 'ASR9K-01', pn_bom_code: 'HW-ROUTER-X1', serial_number: 'SN-R001-001', ne_type: 'Cisco Router ASR 9000' },
    { source_type: 'ne', ne_name: 'NODE01', equipment_name: 'ASR9K-02', pn_bom_code: 'HW-ROUTER-X1', serial_number: 'SN-R001-002', ne_type: 'Cisco Router ASR 9000' },
    { source_type: 'router', ne_name: 'NODE01', equipment_name: 'CAT9500-01', pn_bom_code: 'HW-SWITCH-S1', serial_number: 'SN-S001-001', model: 'Catalyst 9500 Switch' },
    { source_type: 'router', ne_name: 'NODE01', equipment_name: 'CAT9500-02', pn_bom_code: 'HW-SWITCH-S1', serial_number: 'SN-S001-002', model: 'Catalyst 9500 Switch' },
    { source_type: 'router', ne_name: 'NODE01', equipment_name: 'CAT9500-03', pn_bom_code: 'HW-SWITCH-S1', serial_number: 'SN-S001-003', model: 'Catalyst 9500 Switch' },
    { source_type: 'router', ne_name: 'NODE02', equipment_name: 'CAT9500-04', pn_bom_code: 'HW-SWITCH-S1', serial_number: 'SN-S001-004', model: 'Catalyst 9500 Switch' }, // AUTO-SWAP scenario
    { source_type: 'card', ne_name: 'NODE01', equipment_name: 'LC100G-01', pn_bom_code: 'HW-CARD-C1', serial_number: 'SN-C001-001', ne_type: 'Line Card 100G' },
    { source_type: 'card', ne_name: 'NODE01', equipment_name: 'LC100G-02', pn_bom_code: 'HW-CARD-C1', serial_number: 'SN-C001-002', ne_type: 'Line Card 100G' }
];

// Mock Exception Items
const mockExceptions = [
    { item_name: 'CABLE-FO-10M' },
    { item_name: 'SCREW-M6' },
    { item_name: 'CABLE TIES' }
];

async function insertMockData() {
    // Wait for database initialization
    await db.init;
    console.log('📦 Inserting mock data...');

    // Insert DUID Sites
    const insertDUID = db.prepare(`
    INSERT INTO duid_sites (duid, project, product, year, regions, site_code, node_name, work_scope, batch_of_delivery, rack_name, site_name, location_id, province)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

    for (const duid of mockDUIDs) {
        insertDUID.run(duid.duid, duid.project, duid.product, duid.year, duid.regions, duid.site_code, duid.node_name, duid.work_scope, duid.batch_of_delivery, duid.rack_name, duid.site_name, duid.location_id, duid.province);
    }
    console.log(`✅ Inserted ${mockDUIDs.length} DUID sites`);

    // Insert Purchase Orders
    const insertPO = db.prepare(`
    INSERT INTO purchase_orders (contract_no, po_no, po_item, item_code, item_description, unit_price, asset_code, asset_group)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

    for (const po of mockPOs) {
        insertPO.run(po.contract_no, po.po_no, po.po_item, po.item_code, po.item_description, po.unit_price, po.asset_code, po.asset_group);
    }
    console.log(`✅ Inserted ${mockPOs.length} purchase orders`);

    // Insert Equipment Quota
    const insertQuota = db.prepare(`
    INSERT INTO equipment_quota (duid_id, po_id, quantity_allocated, quantity_used, quantity_available)
    VALUES (?, ?, ?, ?, ?)
  `);

    for (const quota of mockQuotas) {
        const duidRow = db.prepare('SELECT id FROM duid_sites WHERE duid = ?').get(quota.duid);
        const poRow = db.prepare('SELECT id FROM purchase_orders WHERE po_no = ? AND item_code = ?').get(quota.po_no, quota.item_code);
        if (duidRow && poRow) {
            insertQuota.run(duidRow.id, poRow.id, quota.quantity_allocated, quota.quantity_used, quota.quantity_available);
        }
    }
    console.log(`✅ Inserted ${mockQuotas.length} equipment quotas`);

    // Insert ISC Records
    const insertISC = db.prepare(`
    INSERT INTO isc_records (project_code, contract_no, location_code, item_code, item_description, serial_number, transaction_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

    for (const isc of mockISC) {
        insertISC.run(isc.project_code, isc.contract_no, isc.location_code, isc.item_code, isc.item_description, isc.serial_number, isc.transaction_date);
    }
    console.log(`✅ Inserted ${mockISC.length} ISC records`);

    // Insert Network Data
    const insertNetwork = db.prepare(`
    INSERT INTO network_data (source_type, ne_name, equipment_name, pn_bom_code, serial_number, vendor_pn, model, ne_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

    for (const net of mockNetwork) {
        insertNetwork.run(net.source_type, net.ne_name, net.equipment_name, net.pn_bom_code, net.serial_number, net.vendor_pn || null, net.model || null, net.ne_type || null);
    }
    console.log(`✅ Inserted ${mockNetwork.length} network records`);

    // Insert Exception Items
    const insertException = db.prepare(`
    INSERT INTO exception_items (item_name, skip_sn_check)
    VALUES (?, 1)
  `);

    for (const exc of mockExceptions) {
        insertException.run(exc.item_name);
    }
    console.log(`✅ Inserted ${mockExceptions.length} exception items`);

    console.log('🎉 Mock data insertion complete!');
}

insertMockData().catch(err => {
    console.error('❌ Mock data insertion failed:', err);
    process.exit(1);
});
