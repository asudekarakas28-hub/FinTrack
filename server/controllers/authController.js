const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { readData, writeData, generateId } = require('../utils/jsonDb');

/**
 * JWT Token Üreten Yardımcı Fonksiyon
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fintrack_jwt_secure_secret_key_2026', {
    expiresIn: '30d'
  });
};

/**
 * @desc    Yeni Kullanıcı Kaydı (Register)
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    // 1. Girdi doğrulama
    if (!name || !email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Lütfen isim, e-posta ve şifre alanlarını doldurun.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        status: 'fail',
        message: 'Şifreniz en az 6 karakter uzunluğunda olmalıdır.'
      });
    }

    const users = readData('users');

    // 2. E-posta adresi çakışma kontrolü
    const userExists = users.find(u => u.email === email);
    if (userExists) {
      return res.status(400).json({
        status: 'fail',
        message: 'Bu e-posta adresiyle zaten kayıtlı bir kullanıcı var.'
      });
    }

    // 3. Şifreyi hash'le
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Yeni kullanıcıyı oluştur
    const newUser = {
      _id: generateId(),
      name,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeData('users', users);

    // 5. Token üret ve yanıt dön
    return res.status(201).json({
      status: 'success',
      token: generateToken(newUser._id),
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email
      }
    });
  } catch (error) {
    console.error('[Auth Controller - Register] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Kullanıcı kaydı yapılırken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Kullanıcı Girişi (Login)
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Girdi doğrulama
    if (!email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Lütfen e-posta ve şifre alanlarını doldurun.'
      });
    }

    const users = readData('users');

    // 2. Kullanıcıyı bul
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(400).json({
        status: 'fail',
        message: 'E-posta veya şifre hatalı. Lütfen bilgilerinizi kontrol edin.'
      });
    }

    // 3. Şifreyi doğrula
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        status: 'fail',
        message: 'E-posta veya şifre hatalı. Lütfen bilgilerinizi kontrol edin.'
      });
    }

    // 4. Başarılı ise token üret ve dön
    return res.status(200).json({
      status: 'success',
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('[Auth Controller - Login] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Giriş işlemi yapılırken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Mevcut Kullanıcı Profilini Getir (Get Profile)
 * @route   GET /api/auth/profile
 * @access  Private (Korumalı)
 */
const getUserProfile = async (req, res) => {
  try {
    // protect middleware tarafından req.user eklenmiş olmalı
    if (!req.user) {
      return res.status(404).json({
        status: 'fail',
        message: 'Kullanıcı profili bulunamadı.'
      });
    }

    return res.status(200).json({
      status: 'success',
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        createdAt: req.user.createdAt
      }
    });
  } catch (error) {
    console.error('[Auth Controller - Profile] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Profil bilgileri çekilirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Kullanıcı Profili Güncelle (Update Profile)
 * @route   PUT /api/auth/profile
 * @access  Private (Korumalı)
 */
const updateUserProfile = async (req, res) => {
  const { name, email } = req.body;
  const userId = req.user._id || req.user.id;

  try {
    if (!name || !email) {
      return res.status(400).json({
        status: 'fail',
        message: 'Lütfen isim ve e-posta alanlarını doldurun.'
      });
    }

    const users = readData('users');

    // 2. E-posta adresi başka bir kullanıcı tarafından kullanılıyor mu?
    const emailConflict = users.find(u => u.email === email && u._id !== userId);
    if (emailConflict) {
      return res.status(400).json({
        status: 'fail',
        message: 'Bu e-posta adresi başka bir kullanıcı tarafından kullanılmaktadır.'
      });
    }

    // 3. Kullanıcıyı bul ve güncelle
    const userIndex = users.findIndex(u => u._id === userId);
    if (userIndex === -1) {
      return res.status(404).json({
        status: 'fail',
        message: 'Kullanıcı bulunamadı.'
      });
    }

    users[userIndex].name = name;
    users[userIndex].email = email;

    writeData('users', users);

    return res.status(200).json({
      status: 'success',
      message: 'Profil bilgileri başarıyla güncellendi.',
      user: {
        id: users[userIndex]._id,
        name: users[userIndex].name,
        email: users[userIndex].email
      }
    });
  } catch (error) {
    console.error('[Auth Controller - Update Profile] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Profil güncellenirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Şifre Değiştir (Change Password)
 * @route   PUT /api/auth/change-password
 * @access  Private (Korumalı)
 */
const changeUserPassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user._id || req.user.id;

  try {
    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        status: 'fail',
        message: 'Lütfen eski ve yeni şifre alanlarının tamamını doldurun.'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        status: 'fail',
        message: 'Yeni şifreniz en az 6 karakter uzunluğunda olmalıdır.'
      });
    }

    const users = readData('users');

    // 2. Kullanıcıyı bul
    const userIndex = users.findIndex(u => u._id === userId);
    if (userIndex === -1) {
      return res.status(404).json({
        status: 'fail',
        message: 'Kullanıcı bulunamadı.'
      });
    }

    const user = users[userIndex];

    // 3. Eski şifreyi doğrula
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        status: 'fail',
        message: 'Eski şifreniz hatalı. Lütfen kontrol edip tekrar deneyin.'
      });
    }

    // 4. Yeni şifreyi hash'le ve kaydet
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    users[userIndex] = user;
    writeData('users', users);

    return res.status(200).json({
      status: 'success',
      message: 'Şifreniz başarıyla güncellendi.'
    });
  } catch (error) {
    console.error('[Auth Controller - Change Password] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Şifre güncellenirken sunucu tarafında bir hata oluştu.'
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  changeUserPassword
};
