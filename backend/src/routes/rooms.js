const router = require('express').Router();
const db = require('../database/db');

router.get('/', (req, res) => {
  const { property_id } = req.query;
  let sql = `SELECT r.*, p.name as property_name,
    (SELECT t.name FROM contracts c JOIN tenants t ON c.tenant_id = t.id
     WHERE c.room_id = r.id AND c.status = 'active' LIMIT 1) as tenant_name,
    (SELECT c.num_occupants FROM contracts c
     WHERE c.room_id = r.id AND c.status = 'active' LIMIT 1) as current_occupants
    FROM rooms r JOIN properties p ON r.property_id = p.id`;
  const params = [];
  if (property_id) { sql += ' WHERE r.property_id = ?'; params.push(property_id); }
  sql += ' ORDER BY r.floor, r.room_number';
  const rooms = db.prepare(sql).all(...params);
  rooms.forEach(room => {
    room.price_tiers = db.prepare('SELECT * FROM room_price_tiers WHERE room_id = ? ORDER BY num_persons').all(room.id);
    if (room.current_occupants && room.price_tiers.length > 0) {
      const tier = room.price_tiers.find(t => t.num_persons === room.current_occupants) || room.price_tiers[room.price_tiers.length - 1];
      room.current_price = tier.price;
    } else {
      room.current_price = room.base_price;
    }
  });
  res.json(rooms);
});

router.get('/:id', (req, res) => {
  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Not found' });
  room.price_tiers = db.prepare('SELECT * FROM room_price_tiers WHERE room_id = ? ORDER BY num_persons').all(room.id);
  res.json(room);
});

router.post('/', (req, res) => {
  const { property_id, room_number, floor, area, base_price, description, price_tiers } = req.body;
  if (!property_id || !room_number) return res.status(400).json({ error: 'Thiếu thông tin' });
  const result = db.prepare(
    'INSERT INTO rooms (property_id, room_number, floor, area, base_price, description) VALUES (?,?,?,?,?,?)'
  ).run(property_id, room_number, floor||null, area||null, base_price||0, description||null);
  if (price_tiers?.length) savePriceTiers(result.lastInsertRowid, price_tiers);
  res.json({ id: result.lastInsertRowid, message: 'Thêm thành công' });
});

router.put('/:id', (req, res) => {
  const { room_number, floor, area, base_price, status, description, price_tiers } = req.body;
  db.prepare('UPDATE rooms SET room_number=?, floor=?, area=?, base_price=?, status=?, description=? WHERE id=?')
    .run(room_number, floor||null, area||null, base_price, status, description||null, req.params.id);
  if (price_tiers !== undefined) savePriceTiers(req.params.id, price_tiers);
  res.json({ message: 'Cập nhật thành công' });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM rooms WHERE id = ?').run(req.params.id);
  res.json({ message: 'Đã xóa' });
});

router.get('/:id/price-history', (req, res) => {
  res.json(db.prepare('SELECT * FROM room_price_history WHERE room_id = ? ORDER BY effective_date DESC, num_persons').all(req.params.id));
});

router.post('/:id/price-tiers', (req, res) => {
  const { tiers, effective_date, reason } = req.body;
  if (!tiers?.length || !effective_date) return res.status(400).json({ error: 'Thiếu thông tin' });
  const today = new Date().toISOString().split('T')[0];
  const ins = db.prepare('INSERT INTO room_price_history (room_id, num_persons, price, effective_date, reason) VALUES (?,?,?,?,?)');
  for (const t of tiers) ins.run(req.params.id, t.num_persons, t.price, effective_date, reason||null);
  if (effective_date <= today) savePriceTiers(req.params.id, tiers);
  res.json({ message: 'Đã lưu', applied: effective_date <= today });
});

router.get('/:id/price', (req, res) => {
  const { num_persons } = req.query;
  const room = db.prepare('SELECT base_price FROM rooms WHERE id = ?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Not found' });
  if (!num_persons) return res.json({ price: room.base_price });
  const tier = db.prepare('SELECT price FROM room_price_tiers WHERE room_id = ? AND num_persons = ?').get(req.params.id, num_persons);
  if (!tier) {
    const highest = db.prepare('SELECT price FROM room_price_tiers WHERE room_id = ? ORDER BY num_persons DESC LIMIT 1').get(req.params.id);
    return res.json({ price: highest?.price || room.base_price });
  }
  res.json({ price: tier.price });
});

function savePriceTiers(roomId, tiers) {
  db.prepare('DELETE FROM room_price_tiers WHERE room_id = ?').run(roomId);
  const ins = db.prepare('INSERT INTO room_price_tiers (room_id, num_persons, price) VALUES (?,?,?)');
  for (const t of tiers) { if (t.num_persons && t.price) ins.run(roomId, t.num_persons, t.price); }
}

function applyScheduledPrices() {
  const today = new Date().toISOString().split('T')[0];
  const pending = db.prepare(`
    SELECT h.* FROM room_price_history h
    WHERE h.effective_date = ?
    AND NOT EXISTS (SELECT 1 FROM room_price_tiers t WHERE t.room_id = h.room_id AND t.num_persons = h.num_persons AND t.price = h.price)
  `).all(today);
  for (const h of pending) {
    db.prepare(`INSERT INTO room_price_tiers (room_id, num_persons, price) VALUES (?,?,?)
      ON CONFLICT(room_id, num_persons) DO UPDATE SET price = excluded.price`).run(h.room_id, h.num_persons, h.price);
    console.log(`[PriceTier] Phòng ${h.room_id}: ${h.num_persons} người = ${h.price}đ`);
  }
}

module.exports = router;
module.exports.applyScheduledPrices = applyScheduledPrices;
