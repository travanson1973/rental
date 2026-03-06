const router = require('express').Router();
const db = require('../database/db');

router.get('/', (req, res) => {
  const { status } = req.query;
  let sql = `SELECT c.*, p.name as property_name, r.room_number, t.name as tenant_name, t.phone as tenant_phone
    FROM contracts c
    JOIN properties p ON c.property_id = p.id
    LEFT JOIN rooms r ON c.room_id = r.id
    JOIN tenants t ON c.tenant_id = t.id`;
  const params = [];
  if (status) { sql += ' WHERE c.status = ?'; params.push(status); }
  sql += ' ORDER BY c.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const row = db.prepare(`
    SELECT c.*, p.name as property_name, r.room_number, t.name as tenant_name, t.phone, t.id_card
    FROM contracts c
    JOIN properties p ON c.property_id = p.id
    LEFT JOIN rooms r ON c.room_id = r.id
    JOIN tenants t ON c.tenant_id = t.id
    WHERE c.id = ?
  `).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { property_id, room_id, tenant_id, start_date, end_date, rent_price, payment_cycle, deposit, num_occupants, notes } = req.body;
  if (!property_id || !tenant_id || !start_date || !rent_price) {
    return res.status(400).json({ error: 'Thiếu thông tin bắt buộc' });
  }
  const result = db.prepare(`
    INSERT INTO contracts (property_id, room_id, tenant_id, start_date, end_date, rent_price, payment_cycle, deposit, num_occupants, notes)
    VALUES (?,?,?,?,?,?,?,?,?,?)
  `).run(property_id, room_id || null, tenant_id, start_date, end_date, rent_price, payment_cycle || 'monthly', deposit || 0, num_occupants || 1, notes);

  // Cập nhật trạng thái phòng
  if (room_id) {
    db.prepare("UPDATE rooms SET status = 'occupied' WHERE id = ?").run(room_id);
  }
  res.json({ id: result.lastInsertRowid, message: 'Tạo hợp đồng thành công' });
});

router.put('/:id', (req, res) => {
  const { start_date, end_date, rent_price, payment_cycle, deposit, num_occupants, notes, status } = req.body;
  db.prepare(`
    UPDATE contracts SET start_date=?, end_date=?, rent_price=?, payment_cycle=?, deposit=?, num_occupants=?, notes=?, status=?
    WHERE id=?
  `).run(start_date, end_date, rent_price, payment_cycle, deposit, num_occupants, notes, status, req.params.id);
  res.json({ message: 'Cập nhật thành công' });
});

router.delete('/:id', (req, res) => {
  const contract = db.prepare('SELECT room_id FROM contracts WHERE id = ?').get(req.params.id);
  db.prepare('DELETE FROM contracts WHERE id = ?').run(req.params.id);
  if (contract?.room_id) {
    db.prepare("UPDATE rooms SET status = 'available' WHERE id = ?").run(contract.room_id);
  }
  res.json({ message: 'Đã xóa' });
});

// Điều chỉnh giá theo kỳ
router.get('/:id/adjustments', (req, res) => {
  res.json(db.prepare('SELECT * FROM price_adjustments WHERE contract_id = ? ORDER BY effective_date').all(req.params.id));
});

router.post('/:id/adjustments', (req, res) => {
  const { effective_date, new_price, reason } = req.body;
  const result = db.prepare(
    'INSERT INTO price_adjustments (contract_id, effective_date, new_price, reason) VALUES (?,?,?,?)'
  ).run(req.params.id, effective_date, new_price, reason);
  res.json({ id: result.lastInsertRowid });
});

module.exports = router;
