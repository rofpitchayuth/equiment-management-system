const db = require('../db');
const bcrypt = require('bcryptjs');

// Create all tables
async function initDatabase() {
  // Wait for database initialization
  await db.init;
  console.log('🗄️  Initializing database...');

  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'field_user')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // DUID Sites table
  db.exec(`
    CREATE TABLE IF NOT EXISTS duid_sites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      duid TEXT UNIQUE NOT NULL,
      project TEXT,
      product TEXT,
      year TEXT,
      regions TEXT,
      site_code TEXT,
      node_name TEXT,
      work_scope TEXT,
      batch_of_delivery TEXT,
      rack_name TEXT,
      site_name TEXT,
      location_id TEXT,
      province TEXT
    );
  `);

  // Purchase Orders table
  db.exec(`
    CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_no TEXT,
      po_no TEXT NOT NULL,
      po_item TEXT,
      item_code TEXT NOT NULL,
      item_description TEXT,
      unit_price REAL,
      asset_code TEXT,
      asset_group TEXT
    );
  `);

  // Equipment Quota table
  db.exec(`
    CREATE TABLE IF NOT EXISTS equipment_quota (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      duid_id INTEGER NOT NULL,
      po_id INTEGER NOT NULL,
      quantity_allocated INTEGER NOT NULL,
      quantity_used INTEGER DEFAULT 0,
      quantity_available INTEGER,
      FOREIGN KEY (duid_id) REFERENCES duid_sites(id),
      FOREIGN KEY (po_id) REFERENCES purchase_orders(id)
    );
  `);

  // ISC Records table
  db.exec(`
    CREATE TABLE IF NOT EXISTS isc_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_code TEXT,
      contract_no TEXT,
      location_code TEXT,
      item_code TEXT,
      item_description TEXT,
      serial_number TEXT,
      transaction_date TEXT
    );
  `);

  // Network Data table
  db.exec(`
    CREATE TABLE IF NOT EXISTS network_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_type TEXT CHECK(source_type IN ('card', 'subcard', 'frame', 'ne', 'router')),
      ne_name TEXT,
      equipment_name TEXT,
      pn_bom_code TEXT,
      serial_number TEXT,
      vendor_pn TEXT,
      model TEXT,
      ne_type TEXT
    );
  `);

  // Equipment Status table
  db.exec(`
    CREATE TABLE IF NOT EXISTS equipment_status (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      duid_id INTEGER NOT NULL,
      po_id INTEGER NOT NULL,
      serial_number TEXT,
      expected_sn TEXT,
      actual_sn TEXT,
      match_status TEXT CHECK(match_status IN ('MATCH', 'AUTO-SWAP', 'ISC_ONLY', 'NETWORK_ONLY', 'NOT_FOUND')),
      match_note TEXT,
      checked_by_field INTEGER DEFAULT 0,
      checked_at DATETIME,
      remark TEXT,
      FOREIGN KEY (duid_id) REFERENCES duid_sites(id),
      FOREIGN KEY (po_id) REFERENCES purchase_orders(id)
    );
  `);

  // Borrowing Records table
  db.exec(`
    CREATE TABLE IF NOT EXISTS borrowing_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_po_id INTEGER NOT NULL,
      to_duid_id INTEGER NOT NULL,
      item_code TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      approved_by INTEGER,
      approved_at DATETIME,
      status TEXT CHECK(status IN ('pending', 'approved', 'returned')) DEFAULT 'pending',
      returned_at DATETIME,
      FOREIGN KEY (from_po_id) REFERENCES purchase_orders(id),
      FOREIGN KEY (to_duid_id) REFERENCES duid_sites(id),
      FOREIGN KEY (approved_by) REFERENCES users(id)
    );
  `);

  // Exception Items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS exception_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT UNIQUE NOT NULL,
      skip_sn_check INTEGER DEFAULT 1
    );
  `);

  // Field Quantity Adjustments table
  db.exec(`
    CREATE TABLE IF NOT EXISTS field_quantity_adjustments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      duid_id INTEGER NOT NULL,
      po_id INTEGER NOT NULL,
      item_code TEXT NOT NULL,
      item_description TEXT,
      po_quantity INTEGER NOT NULL,
      field_quantity INTEGER NOT NULL,
      quantity_difference INTEGER NOT NULL,
      reason TEXT,
      requested_by INTEGER NOT NULL,
      requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
      reviewed_by INTEGER,
      reviewed_at DATETIME,
      admin_notes TEXT,
      FOREIGN KEY (duid_id) REFERENCES duid_sites(id),
      FOREIGN KEY (po_id) REFERENCES purchase_orders(id),
      FOREIGN KEY (requested_by) REFERENCES users(id),
      FOREIGN KEY (reviewed_by) REFERENCES users(id)
    );
  `);

  console.log('✅ Database tables created successfully');

  // Insert default users
  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    const adminPassword = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('admin', adminPassword, 'admin');
    console.log('✅ Default admin user created (username: admin, password: admin123)');
  }

  const fieldUserExists = db.prepare('SELECT id FROM users WHERE username = ?').get('field');
  if (!fieldUserExists) {
    const fieldPassword = bcrypt.hashSync('field123', 10);
    db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('field', fieldPassword, 'field_user');
    console.log('✅ Default field user created (username: field, password: field123)');
  }

  console.log('🎉 Database initialization complete!');
}

// Run initialization
initDatabase().catch(err => {
  console.error('❌ Database initialization failed:', err);
  process.exit(1);
});
