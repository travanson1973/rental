const router = require('express').Router();
const db = require('../database/db');

router.get('/', (req, res) => {
  const { property_id } = req.query;
  if (!property_id) return res.status(400).json({ error: 'Cần property_id' });
  const row = db.prepare(
    'SELECT * FROM utilities_config WHERE property_id = ? ORDER BY effective_date DESC LIMIT 1'
  ).get(property_id);
  if (!row) return res.json(null);
  res.json({ ...row, elec_tiers: JSON.parse(row.elec_tiers) });
});

router.post('/', (req, res) => {
  const { property_id, elec_tiers, water_price, water_mode, laundry_price, effective_date } = req.body;
  if (!property_id) return res.status(400).json({ error: 'Cần property_id' });
  const result = db.prepare(`
    INSERT INTO utilities_config (property_id, elec_tiers, water_price, water_mode, laundry_price, effective_date)
    VALUES (?,?,?,?,?,?)
  `).run(property_id, JSON.stringify(elec_tiers), water_price, water_mode || 'usage', laundry_price, effective_date || new Date().toISOString().split('T')[0]);
  res.json({ id: result.lastInsertRowid, message: 'Lưu thành công' });
});

module.exports = router;
