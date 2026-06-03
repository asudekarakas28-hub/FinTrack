const express = require('express');
const { getGoalsAndAchievements, updateGoals } = require('../controllers/goalController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Tüm rotalar korumalıdır (Oturum açmış kullanıcı gerektirir)
router.route('/')
  .get(protect, getGoalsAndAchievements)
  .put(protect, updateGoals);

module.exports = router;
