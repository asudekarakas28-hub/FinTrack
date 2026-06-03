const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getStockPrices, getMarketRates } = require('../controllers/stockController');

// /api/stocks/prices - Önerilen hisselerin güncel fiyatlarını çek (JWT Korumalı)
router.get('/prices', protect, getStockPrices);

// /api/stocks/market - Canlı Altın ve döviz kurlarını çek (JWT Korumalı)
router.get('/market', protect, getMarketRates);

module.exports = router;
