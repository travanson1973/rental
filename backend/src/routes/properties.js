const router = require('express').Router();
const db = require('../database/db');

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, 
      (SELECT COUNT(*) FROM rooms r WHERE r.property_id = p.id) as total_rooms,
      (SELECT COUNT(*) FROM rooms r WHERE r.property_id = p.id AND r.status = 'occupied') as occupied_rooms
    FROM properties p ORDER BY p.created_at DESC
  `).all();
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { name, address, type, description } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'name và type là bắt buộc' });
  const result = db.prepare(
    'INSERT INTO properties (name, address, type, description) VALUES (?, ?, ?, ?)'
  ).run(name, address, type, description);
  res.json({ id: result.lastInsertRowid, message: 'Thêm thành công' });
});

router.put('/:id', (req, res) => {
  const { name, address, type, description } = req.body;
  db.prepare(
    'UPDATE properties SET name=?, address=?, type=?, description=? WHERE id=?'
  ).run(name, address, type, description, req.params.id);
  res.json({ message: 'Cập nhật thành công' });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM properties WHERE id = ?').run(req.params.id);
  res.json({ message: 'Đã xóa' });
});

module.exports = router;
