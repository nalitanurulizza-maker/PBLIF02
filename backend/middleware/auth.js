const jwt = require('jsonwebtoken');

// Pastikan pengirim sudah login (membawa token yang sah)
function wajibLogin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role }
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Sesi tidak valid atau sudah berakhir, silakan login ulang',
    });
  }
}

// Pastikan peran pengirim sesuai, contoh: wajibRole('koordinator')
function wajibRole(...peran) {
  return (req, res, next) => {
    if (!peran.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki akses' });
    }
    next();
  };
}

module.exports = { wajibLogin, wajibRole };