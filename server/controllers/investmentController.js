const { readData, writeData, generateId } = require('../utils/jsonDb');

// Canlı fiyat ve kur önbelleğini okumak için stockController modülünü bağla
let stockController = null;
try {
  stockController = require('./stockController');
} catch (err) {
  console.warn('[Investment Controller] stockController modülü yüklenemedi:', err.message);
}

/**
 * @desc    Yeni Yatırım Ekle
 * @route   POST /api/investments
 * @access  Private (Korumalı)
 */
const addInvestment = async (req, res) => {
  const { type, name, amount, purchasePrice, currentPrice, date, unit } = req.body;

  try {
    // 1. Girdi doğrulamaları
    if (!type || !name || amount === undefined || purchasePrice === undefined || currentPrice === undefined) {
      return res.status(400).json({
        status: 'fail',
        message: 'Lütfen tür, isim, miktar, alış fiyatı ve güncel fiyat alanlarını doldurun.'
      });
    }

    const parsedAmount = Number(amount);
    const parsedPurchasePrice = Number(purchasePrice);
    const parsedCurrentPrice = Number(currentPrice);

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Yatırım miktarı sıfırdan büyük geçerli bir sayı olmalıdır.'
      });
    }

    if (isNaN(parsedPurchasePrice) || parsedPurchasePrice < 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Alış fiyatı sıfır veya daha büyük geçerli bir sayı olmalıdır.'
      });
    }

    if (isNaN(parsedCurrentPrice) || parsedCurrentPrice < 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Güncel fiyat sıfır veya daha büyük geçerli bir sayı olmalıdır.'
      });
    }

    // Türkçe binlik ayrıcı nokta hatası iyileştirmesi (Self-healing)
    let healedPurchasePrice = parsedPurchasePrice;
    if (healedPurchasePrice > 0 && parsedCurrentPrice > 0 && parsedAmount > 0) {
      const expectedTotal = parsedAmount * parsedCurrentPrice;
      const totalIfTotal = healedPurchasePrice;
      const totalIfUnit = parsedAmount * healedPurchasePrice;
      
      const ratioTotal = expectedTotal / totalIfTotal;
      const ratioUnit = expectedTotal / totalIfUnit;
      
      if ((ratioTotal >= 800 && ratioTotal <= 1200) || (ratioUnit >= 800 && ratioUnit <= 1200)) {
        healedPurchasePrice = healedPurchasePrice * 1000;
      }
    }

    // Şimdi unit vs total tespiti yapalım
    let computedTotalCost = healedPurchasePrice;
    if (parsedAmount > 1 && parsedCurrentPrice > 0) {
      const totalIfUnit = parsedAmount * healedPurchasePrice;
      const totalIfTotal = healedPurchasePrice;
      const expectedTotal = parsedAmount * parsedCurrentPrice;

      const diffUnit = Math.abs(totalIfUnit - expectedTotal);
      const diffTotal = Math.abs(totalIfTotal - expectedTotal);
      if (diffUnit < diffTotal) {
        computedTotalCost = totalIfUnit;
      } else {
        computedTotalCost = totalIfTotal;
      }
    } else if (parsedAmount > 1) {
      computedTotalCost = parsedAmount * healedPurchasePrice;
    }

    // investments.json'a UNIT price olarak kaydetmek için geri bölüyoruz
    const finalUnitPurchasePrice = Number((computedTotalCost / parsedAmount).toFixed(4));

    const investments = readData('investments');

    // 4. Veritabanına ekle
    const investmentId = generateId();
    const newInvestment = {
      _id: investmentId,
      user: req.user._id || req.user.id,
      type,
      name,
      amount: parsedAmount,
      purchasePrice: finalUnitPurchasePrice,
      currentPrice: parsedCurrentPrice,
      date: date ? new Date(date).toISOString() : new Date().toISOString(),
      unit: type === 'Altın' ? (unit || 'gr') : undefined // Altın için birim bilgisi
    };

    investments.push(newInvestment);
    writeData('investments', investments);

    // Otomatik İşlem Kaydı Oluştur
    try {
      const transactions = readData('transactions');
      let descriptionStr = '';
      if (type === 'Hisse Senedi') {
        descriptionStr = `${name} hissesi yatırımı eklendi`;
      } else if (type === 'Altın') {
        descriptionStr = `${parsedAmount} ${unit || 'Gram'} Altın yatırımı yapıldı`;
      } else if (type === 'Dolar') {
        descriptionStr = `${parsedAmount} USD yatırımı eklendi`;
      } else if (type === 'Euro') {
        descriptionStr = `${parsedAmount} EUR yatırımı eklendi`;
      } else {
        descriptionStr = `${name} yatırımı yapıldı`;
      }

      const newTransaction = {
        _id: generateId(),
        investmentId: investmentId,
        user: req.user._id || req.user.id,
        type: 'expense',
        category: 'Yatırım',
        amount: Number(computedTotalCost.toFixed(2)),
        description: descriptionStr,
        date: newInvestment.date,
        isInvestment: true,
        investmentType: type
      };

      transactions.push(newTransaction);
      writeData('transactions', transactions);
    } catch (err) {
      console.warn('[Investment Controller] Otomatik işlem kaydı oluşturulamadı:', err.message);
    }

    return res.status(201).json({
      status: 'success',
      message: 'Yatırım kaydı başarıyla eklendi.',
      data: {
        investment: newInvestment
      }
    });
  } catch (error) {
    console.error('[Investment Controller - Add] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Yatırım kaydı eklenirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Kullanıcının Tüm Yatırımlarını Listele (İsteğe bağlı performans hesaplamalarıyla)
 * @route   GET /api/investments
 * @access  Private (Korumalı)
 */
const getInvestments = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    let investmentsRaw = readData('investments').filter(i => i.user === userId);
    
    // Tarihe göre sırala
    investmentsRaw.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Canlı kurları ve hisse fiyatlarını taze olarak asenkron getir (Otomatik cache denetimi ile)
    let liveRates = null;
    let liveStocks = null;
    try {
      if (stockController && stockController.fetchMarketRatesInternal) {
        liveRates = await stockController.fetchMarketRatesInternal();
      } else {
        liveRates = (stockController && stockController.marketCache) ? stockController.marketCache.data : null;
      }

      if (stockController && stockController.fetchStockPricesInternal) {
        liveStocks = await stockController.fetchStockPricesInternal();
      } else {
        liveStocks = (stockController && stockController.stockCache) ? stockController.stockCache.data : null;
      }
    } catch (err) {
      console.warn('[Investment Controller] Canlı fiyat verileri asenkron getirilemedi, yedekler kullanılacak:', err.message);
    }

    // Her yatırım için performans detaylarını hesapla
    const investments = investmentsRaw.map(inv => {
      const amount = Number(inv.amount) || 0;
      const purchasePrice = Number(inv.purchasePrice) || 0;
      let currentPrice = Number(inv.currentPrice) || 0;

      // Canlı döviz & altın kurlarını uygula
      if (liveRates) {
        if (inv.type === 'Altın' && liveRates.GOLD) {
          const multiplier = inv.unit === 'kg' ? 1000 : 1;
          currentPrice = liveRates.GOLD.price * multiplier;
        } else if (inv.type === 'Dolar' && liveRates.USD) {
          currentPrice = liveRates.USD.price;
        } else if (inv.type === 'Euro' && liveRates.EUR) {
          currentPrice = liveRates.EUR.price;
        }
      }

      // Canlı hisse senedi fiyatlarını uygula
      if (liveStocks && inv.type === 'Hisse Senedi') {
        const matchingStock = liveStocks.find(s => s.code === inv.name.toUpperCase());
        if (matchingStock && matchingStock.price) {
          currentPrice = matchingStock.price;
        }
      }

      // Türkçe binlik ayrıcı nokta hatası iyileştirmesi (Self-healing)
      let healedPurchasePrice = purchasePrice;
      if (healedPurchasePrice > 0 && currentPrice > 0) {
        const ratio = currentPrice / healedPurchasePrice;
        if (ratio >= 800 && ratio <= 1200) {
          healedPurchasePrice = healedPurchasePrice * 1000;
        }
      }

      const totalCost = amount * healedPurchasePrice; // Doğru maliyet formülü
      const totalCurrentValue = amount * currentPrice; // Doğru güncel değer
      const profitOrLoss = totalCurrentValue - totalCost; // Doğru kar / zarar
      // Sıfıra bölme hatasını önle
      const performanceRate = totalCost > 0 ? (profitOrLoss / totalCost) * 100 : 0;

      return {
        ...inv,
        amount,
        purchasePrice,
        currentPrice,
        totalCost,
        totalCurrentValue,
        currentValue: totalCurrentValue, // Frontend app.js expects currentValue
        profitOrLoss,
        profitLoss: profitOrLoss, // Frontend app.js expects profitLoss
        performanceRate,
        profitLossPercentage: performanceRate // Frontend app.js expects profitLossPercentage
      };
    });

    // Toplam Portföy Özeti Hesapla
    let totalPortfolioCost = 0;
    let totalPortfolioValue = 0;

    investments.forEach(inv => {
      totalPortfolioCost += inv.totalCost;
      totalPortfolioValue += inv.totalCurrentValue;
    });

    const totalProfitOrLoss = totalPortfolioValue - totalPortfolioCost;
    const totalPerformanceRate = totalPortfolioCost > 0 ? (totalProfitOrLoss / totalPortfolioCost) * 100 : 0;

    const stats = {
      totalValue: totalPortfolioValue,
      totalCost: totalPortfolioCost,
      totalProfitLoss: totalProfitOrLoss,
      totalProfitLossPercentage: totalPerformanceRate
    };

    return res.status(200).json({
      status: 'success',
      investments, // Return at root level for frontend app.js
      stats,       // Return at root level for frontend app.js
      data: {
        summary: {
          totalCost: totalPortfolioCost,
          totalValue: totalPortfolioValue,
          totalProfitOrLoss,
          totalPerformanceRate
        },
        investments
      }
    });
  } catch (error) {
    console.error('[Investment Controller - Get] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Yatırımlar listelenirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Yatırım Sil
 * @route   DELETE /api/investments/:id
 * @access  Private (Korumalı)
 */
const deleteInvestment = async (req, res) => {
  try {
    const investmentId = req.params.id;
    const userId = req.user._id || req.user.id;
    const investments = readData('investments');

    // 1. Yatırımı bul
    const investmentIndex = investments.findIndex(i => i._id === investmentId);
    if (investmentIndex === -1) {
      return res.status(404).json({
        status: 'fail',
        message: 'Belirtilen kimliğe sahip bir yatırım kaydı bulunamadı.'
      });
    }

    // 2. Güvenlik Kontrolü: Yatırım gerçekten bu kullanıcıya mı ait?
    if (investments[investmentIndex].user !== userId) {
      return res.status(401).json({
        status: 'fail',
        message: 'Yetkisiz işlem! Başka bir kullanıcının yatırım kaydını silemezsiniz.'
      });
    }

    // 3. Yatırımı sil
    investments.splice(investmentIndex, 1);
    writeData('investments', investments);

    // İlişkili işlem kaydını da sil
    try {
      const transactions = readData('transactions');
      const transactionIndex = transactions.findIndex(t => t.investmentId === investmentId || t._id === investmentId);
      if (transactionIndex !== -1) {
        transactions.splice(transactionIndex, 1);
        writeData('transactions', transactions);
      }
    } catch (err) {
      console.warn('[Investment Controller] İlişkili işlem silinirken hata:', err.message);
    }

    return res.status(200).json({
      status: 'success',
      message: 'Yatırım kaydı başarıyla silindi.'
    });

  } catch (error) {
    console.error('[Investment Controller - Delete] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Yatırım silinirken sunucu tarafında bir hata oluştu.'
    });
  }
};

module.exports = {
  addInvestment,
  getInvestments,
  deleteInvestment
};
