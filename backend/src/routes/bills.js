const router = require('express').Router();
const db = require('../database/db');

function calcTiered(usage, tiers) {
  let total = 0, rem = usage;
  for (const tier of tiers) {
    if (rem <= 0) break;
    const cap = tier.to - tier.from;
    const used = Math.min(rem, cap);
    total += used * tier.price;
    rem -= used;
  }
  return total;
}

function calcBillTotal(bill, contract, config) {
  const elecUsage = (bill.elec_end || 0) - (bill.elec_start || 0);
  const waterUsage = (bill.water_end || 0) - (bill.water_start || 0);
  const tiers = JSON.parse(config?.elec_tiers || '[{"from":0,"to":999999,"price":3500}]');
  
  const elec_amount = calcTiered(elecUsage, tiers);
  const water_amount = config?.water_mode === 'person'
    ? (contract.num_occupants || 1) * (config?.water_price || 15000)
    : waterUsage * (config?.water_price || 15000);
  const laundry_amount = (bill.laundry_count || 0) * (config?.laundry_price || 5000);
  const total = (contract.rent_price || 0) + elec_amount + water_amount + laundry_amount - (bill.discount || 0);
  return { elec_amount, water_amount, laundry_amount, total: Math.max(0, total) };
}

router.get('/', (req, res) => {
  const { contract_id, month } = req.query;
  let sql = `SELECT b.*, c.rent_price, t.name as tenant_name, r.room_number, p.name as property_name
    FROM monthly_bills b
    JOIN contracts c ON b.contract_id = c.id
    JOIN tenants t ON c.tenant_id = t.id
    LEFT JOIN rooms r ON c.room_id = r.id
    JOIN properties p ON c.property_id = p.id WHERE 1=1`;
  const params = [];
  if (contract_id) { sql += ' AND b.contract_id = ?'; params.push(contract_id); }
  if (month) { sql += ' AND b.bill_month = ?'; params.push(month); }
  sql += ' ORDER BY b.bill_month DESC';
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { contract_id, bill_month, elec_start, elec_end, water_start, water_end, laundry_count, discount, notes } = req.body;
  if (!contract_id || !bill_month) return res.status(400).json({ error: 'Thiếu thông tin' });

  const contract = db.prepare('SELECT * FROM contracts WHERE id = ?').get(contract_id);
  if (!contract) return res.status(404).json({ error: 'Hợp đồng không tồn tại' });

  const config = db.prepare(
    'SELECT * FROM utilities_config WHERE property_id = ? ORDER BY effective_date DESC LIMIT 1'
  ).get(contract.property_id);

  const bill = { elec_start, elec_end, water_start, water_end, laundry_count, discount };
  const { elec_amount, water_amount, laundry_amount, total } = calcBillTotal(bill, contract, config);

  const result = db.prepare(`
    INSERT OR REPLACE INTO monthly_bills
    (contract_id, bill_month, elec_start, elec_end, water_start, water_end, laundry_count, elec_amount, water_amount, laundry_amount, discount, notes, total)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(contract_id, bill_month, elec_start||0, elec_end||0, water_start||0, water_end||0, laundry_count||0, elec_amount, water_amount, laundry_amount, discount||0, notes, total);

  res.json({ id: result.lastInsertRowid, elec_amount, water_amount, laundry_amount, total });
});

router.put('/:id/pay', (req, res) => {
  db.prepare("UPDATE monthly_bills SET is_paid=1, paid_date=date('now') WHERE id=?").run(req.params.id);
  res.json({ message: 'Đã đánh dấu thanh toán' });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM monthly_bills WHERE id = ?').run(req.params.id);
  res.json({ message: 'Đã xóa' });
});

// Thống kê dashboard
router.get('/stats/summary', (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const totalRooms = db.prepare("SELECT COUNT(*) as c FROM rooms").get().c;
  const occupied = db.prepare("SELECT COUNT(*) as c FROM rooms WHERE status='occupied'").get().c;
  const revenue = db.prepare("SELECT COALESCE(SUM(total),0) as s FROM monthly_bills WHERE bill_month=? AND is_paid=1").get(month).s;
  const pending = db.prepare("SELECT COALESCE(SUM(total),0) as s FROM monthly_bills WHERE bill_month=? AND is_paid=0").get(month).s;
  const expiringContracts = db.prepare(`
    SELECT c.*, t.name as tenant_name, r.room_number, p.name as property_name
    FROM contracts c JOIN tenants t ON c.tenant_id=t.id
    LEFT JOIN rooms r ON c.room_id=r.id JOIN properties p ON c.property_id=p.id
    WHERE c.status='active' AND c.end_date BETWEEN date('now') AND date('now','+30 days')
  `).all();
  res.json({ totalRooms, occupied, available: totalRooms - occupied, revenue, pending, expiringContracts });
});

module.exports = router;
