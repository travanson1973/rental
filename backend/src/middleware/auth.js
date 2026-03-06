const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'rental_secret';

// Xác thực token
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Chưa đăng nhập' });
  }
  try {
    const token = header.split(' ')[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Phiên đăng nhập hết hạn' });
  }
}

// Chỉ admin
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Không có quyền thực hiện' });
  }
  next();
}

// Admin hoặc manager
function requireManager(req, res, next) {
  if (!['admin', 'manager'].includes(req.user?.role)) {
    return res.status(403).json({ error: 'Không có quyền thực hiện' });
  }
  next();
}

// Chỉ GET được phép với viewer, write cần manager+
function readOnly(req, res, next) {
  if (req.method === 'GET') return next();
  return requireManager(req, res, next);
}

module.exports = { authenticate, requireAdmin, requireManager, readOnly };
