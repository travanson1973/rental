const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
require('dotenv').config();

const app = express();
const db = require('./database/db');
const { authenticate, readOnly, requireManager } = require('./middleware/auth');

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Auth (không cần token)
app.use('/api/auth', require('./routes/auth'));

// Các routes cần đăng nhập
// viewer: chỉ GET | manager: GET + POST/PUT/DELETE | admin: tất cả
app.use('/api/properties', authenticate, readOnly, require('./routes/properties'));
const roomsRouter = require('./routes/rooms');
app.use('/api/rooms',      authenticate, readOnly, roomsRouter);
app.use('/api/tenants',    authenticate, readOnly, require('./routes/tenants'));
app.use('/api/contracts',  authenticate, readOnly, require('./routes/contracts'));
app.use('/api/bills',      authenticate, readOnly, require('./routes/bills'));
app.use('/api/utilities',  authenticate, requireManager, require('./routes/utilities'));
app.use('/api/users',      require('./routes/users')); // auth inside route

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Cron: điều chỉnh giá lúc 00:05 mỗi ngày
cron.schedule('5 0 * * *', () => {
  const today = new Date().toISOString().split('T')[0];
  const adjustments = db.prepare(
    "SELECT * FROM price_adjustments WHERE effective_date = ? AND status = 'pending'"
  ).all(today);
  for (const adj of adjustments) {
    db.prepare('UPDATE contracts SET rent_price = ? WHERE id = ?').run(adj.new_price, adj.contract_id);
    db.prepare("UPDATE price_adjustments SET status = 'applied' WHERE id = ?").run(adj.id);
    console.log(`[Cron] Giá HĐ ${adj.contract_id} -> ${adj.new_price}`);
  }
  roomsRouter.applyScheduledPrices();
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => console.log(`✅ Server: http://0.0.0.0:${PORT}`));
