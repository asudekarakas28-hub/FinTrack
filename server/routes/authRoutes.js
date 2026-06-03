const express = require('express');
const { registerUser, loginUser, getUserProfile, updateUserProfile, changeUserPassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Kayıt olma rotası
router.post('/register', registerUser);

// Giriş yapma rotası
router.post('/login', loginUser);

// Aktif kullanıcı profilini çekme rotası (Korumalı)
router.get('/me', protect, getUserProfile);

// Kullanıcı profili güncelleme rotası (Korumalı)
router.put('/profile', protect, updateUserProfile);

// Kullanıcı şifresi değiştirme rotası (Korumalı)
router.put('/change-password', protect, changeUserPassword);

module.exports = router;
