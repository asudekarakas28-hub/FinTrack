const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  addInvestment,
  getInvestments,
  deleteInvestment
} = require('../controllers/investmentController');

// /api/investments - Yatırım Ekleme ve Listeleme (JWT Korumalı)
router.route('/')
  .post(protect, addInvestment)
  .get(protect, getInvestments);

// /api/investments/:id - Yatırım Kaydı Silme (JWT Korumalı)
router.route('/:id')
  .delete(protect, deleteInvestment);

module.exports = router;
