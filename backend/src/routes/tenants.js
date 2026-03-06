const router = require('express').Router();
const db = require('../database/db');
const upload = require('../middleware/upload');

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM tenants ORDER BY name').all();
  res.json(rows.map(r => ({ ...r, documents: JSON.parse(r.documents || '[]') })));
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json({ ...row, documents: JSON.parse(row.documents || '[]') });
});

router.post('/', upload.array('documents', 10), (req, res) => {
  const { name, id_card, phone, email, address } = req.body;
  if (!name) return res.status(400).json({ error: 'Tên là bắt buộc' });
  const docs = (req.files || []).map(f => f.filename);
  const result = db.prepare(
    'INSERT INTO tenants (name, id_card, phone, email, address, documents) VALUES (?,?,?,?,?,?)'
  ).run(name, id_card, phone, email, address, JSON.stringify(docs));
  res.json({ id: result.lastInsertRowid, message: 'Thêm thành công' });
});

router.put('/:id', upload.array('documents', 10), (req, res) => {
  const { name, id_card, phone, email, address } = req.body;
  const existing = db.prepare('SELECT documents FROM tenants WHERE id = ?').get(req.params.id);
  const oldDocs = JSON.parse(existing?.documents || '[]');
  const newDocs = (req.files || []).map(f => f.filename);
  const docs = [...oldDocs, ...newDocs];
  db.prepare(
    'UPDATE tenants SET name=?, id_card=?, phone=?, email=?, address=?, documents=? WHERE id=?'
  ).run(name, id_card, phone, email, address, JSON.stringify(docs), req.params.id);
  res.json({ message: 'Cập nhật thành công' });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM tenants WHERE id = ?').run(req.params.id);
  res.json({ message: 'Đã xóa' });
});

module.exports = router;
