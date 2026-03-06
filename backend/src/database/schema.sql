PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS properties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  address TEXT,
  type TEXT CHECK(type IN ('whole','room')) NOT NULL DEFAULT 'room',
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_number TEXT NOT NULL,
  floor INTEGER,
  area REAL,
  base_price REAL NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'available' CHECK(status IN ('available','occupied','maintenance')),
  description TEXT
);

CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  id_card TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  documents TEXT DEFAULT '[]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL REFERENCES properties(id),
  room_id INTEGER REFERENCES rooms(id),
  tenant_id INTEGER NOT NULL REFERENCES tenants(id),
  start_date DATE NOT NULL,
  end_date DATE,
  rent_price REAL NOT NULL,
  payment_cycle TEXT DEFAULT 'monthly' CHECK(payment_cycle IN ('monthly','quarterly','yearly')),
  deposit REAL DEFAULT 0,
  num_occupants INTEGER DEFAULT 1,
  notes TEXT,
  status TEXT DEFAULT 'active' CHECK(status IN ('active','expired','terminated')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS utilities_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL REFERENCES properties(id),
  elec_tiers TEXT DEFAULT '[{"from":0,"to":999999,"price":3500}]',
  water_price REAL DEFAULT 15000,
  water_mode TEXT DEFAULT 'usage' CHECK(water_mode IN ('usage','person')),
  laundry_price REAL DEFAULT 5000,
  effective_date DATE DEFAULT (date('now')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS monthly_bills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id),
  bill_month TEXT NOT NULL,
  elec_start REAL DEFAULT 0,
  elec_end REAL DEFAULT 0,
  water_start REAL DEFAULT 0,
  water_end REAL DEFAULT 0,
  laundry_count INTEGER DEFAULT 0,
  elec_amount REAL DEFAULT 0,
  water_amount REAL DEFAULT 0,
  laundry_amount REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  notes TEXT,
  total REAL DEFAULT 0,
  is_paid INTEGER DEFAULT 0,
  paid_date DATE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(contract_id, bill_month)
);

CREATE TABLE IF NOT EXISTS price_adjustments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL REFERENCES contracts(id),
  effective_date DATE NOT NULL,
  new_price REAL NOT NULL,
  reason TEXT,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending','applied','cancelled'))
);

-- Đơn giá phòng theo số người ở (hiện tại)
CREATE TABLE IF NOT EXISTS room_price_tiers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  num_persons INTEGER NOT NULL,
  price REAL NOT NULL,
  UNIQUE(room_id, num_persons)
);

-- Lịch sử điều chỉnh đơn giá phòng
CREATE TABLE IF NOT EXISTS room_price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  num_persons INTEGER NOT NULL,
  price REAL NOT NULL,
  effective_date DATE NOT NULL,
  reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Người dùng hệ thống
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK(role IN ('admin','manager','viewer')),
  is_active INTEGER DEFAULT 1,
  last_login DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
