const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../database/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Tất cả routes đều cần đăng nhập + admin
router.use(authenticate, requireAdmin);

const ROLES = { admin: 'Quản trị viên', manager: 'Quản lý', viewer: 'Xem' };

// Danh sách users
router.get('/', (req, res) => {
  const users = db.prepare(
    'SELECT id, username, full_name, role, is_active, last_login, created_at FROM users ORDER BY created_at DESC'
  ).all();
  res.json(users);
});

// Thêm user
router.post('/', (req, res) => {
  const { username, password, full_name, role } = req.body;
  if (!username || !password || !full_name || !role) {
    return res.status(400).json({ error: 'Thiếu thông tin bắt buộc' });
  }
  if (password.length < 6) return res.status(400).json({ error: 'Mật khẩu tối thiểu 6 ký tự' });
  if (!Object.keys(ROLES).includes(role)) return res.status(400).json({ error: 'Role không hợp lệ' });

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) return res.status(400).json({ error: 'Tên đăng nhập đã tồn tại' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (username, password_hash, full_name, role) VALUES (?,?,?,?)'
  ).run(username, hash, full_name, role);

  res.json({ id: result.lastInsertRowid, message: 'Tạo tài khoản thành công' });
});

// Cập nhật user (không đổi password ở đây)
router.put('/:id', (req, res) => {
  const { full_name, role, is_active } = req.body;
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy user' });

  // Không cho xóa quyền admin của chính mình
  if (target.role === 'admin' && role !== 'admin') {
    const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role='admin' AND is_active=1").get().c;
    if (adminCount <= 1) return res.status(400).json({ error: 'Phải có ít nhất 1 admin' });
  }

  db.prepare('UPDATE users SET full_name=?, role=?, is_active=? WHERE id=?')
    .run(full_name, role, is_active ? 1 : 0, req.params.id);
  res.json({ message: 'Cập nhật thành công' });
});

// Reset mật khẩu (admin đặt lại cho user khác)
router.put('/:id/reset-password', (req, res) => {
  const { new_password } = req.body;
  if (!new_password || new_password.length < 6) return res.status(400).json({ error: 'Mật khẩu tối thiểu 6 ký tự' });
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(new_password, 10), req.params.id);
  res.json({ message: 'Đặt lại mật khẩu thành công' });
});

// Xóa user
router.delete('/:id', (req, res) => {
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy' });
  if (target.role === 'admin') {
    const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role='admin'").get().c;
    if (adminCount <= 1) return res.status(400).json({ error: 'Không thể xóa admin duy nhất' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: 'Đã xóa' });
});

module.exports = router;
