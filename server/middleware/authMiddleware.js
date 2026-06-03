const jwt = require('jsonwebtoken');
const { readData } = require('../utils/jsonDb');

/**
 * JWT Doğrulama ve Rota Koruma Ara Yazılımı (Middleware)
 */
const protect = async (req, res, next) => {
  let token;

  // Authorization başlığında Bearer token denetimi
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // "Bearer <token>" dizisinden token kısmını ayır
      token = req.headers.authorization.split(' ')[1];

      // Token'ı doğrula
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fintrack_jwt_secure_secret_key_2026');

      // Kullanıcıyı veritabanından al ve istek nesnesine ekle
      const users = readData('users');
      const user = users.find(u => u._id === decoded.id);
      
      if (user) {
        // Şifreyi çıkar
        const { password, ...userWithoutPassword } = user;
        req.user = userWithoutPassword;
      } else {
        req.user = null;
      }

      next();
    } catch (error) {
      console.error('[Auth Middleware] Yetkilendirme Hatası:', error.message);
      return res.status(401).json({
        status: 'fail',
        message: 'Yetkiniz yok! Geçersiz veya süresi dolmuş oturum anahtarı.'
      });
    }
  }

  // Eğer token hiç gönderilmemişse
  if (!token) {
    return res.status(401).json({
      status: 'fail',
      message: 'Lütfen oturum açın! Oturum açmadan bu işlemi gerçekleştiremezsiniz.'
    });
  }
};

module.exports = {
  protect
};
