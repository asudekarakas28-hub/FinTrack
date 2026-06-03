const express = require('express');
const { addTransaction, getTransactions, deleteTransaction, getTransactionAnalysis, exportTransactionsCSV, getFinancialSuggestions } = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Analiz rotası (Dinamik çakışmaları önlemek için :id'den önce tanımlanmalı)
router.route('/analysis')
  .get(protect, getTransactionAnalysis);

// CSV Export rotası (Dinamik çakışmaları önlemek için :id'den önce tanımlanmalı)
router.route('/export')
  .get(protect, exportTransactionsCSV);

// Finansal Öneri rotası (Dinamik çakışmaları önlemek için :id'den önce tanımlanmalı)
router.route('/suggestions')
  .get(protect, getFinancialSuggestions);

// Tüm rotalar korumalıdır (protect middleware'i kullanılır)
router.route('/')
  .post(protect, addTransaction)
  .get(protect, getTransactions);

router.route('/:id')
  .delete(protect, deleteTransaction);

module.exports = router;
