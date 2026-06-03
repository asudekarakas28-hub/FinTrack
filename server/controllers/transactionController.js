const { readData, writeData, generateId } = require('../utils/jsonDb');

/**
 * @desc    Yeni Gelir/Gider İşlemi Ekle
 * @route   POST /api/transactions
 * @access  Private (Korumalı)
 */
const addTransaction = async (req, res) => {
  const { type, category, amount, description, date } = req.body;

  try {
    // 1. Girdi doğrulamaları
    if (!type || !category || amount === undefined) {
      return res.status(400).json({
        status: 'fail',
        message: 'Lütfen işlem türü, kategori ve miktar alanlarını doldurun.'
      });
    }

    if (type !== 'income' && type !== 'expense') {
      return res.status(400).json({
        status: 'fail',
        message: 'Geçersiz işlem türü! Tür yalnızca "income" veya "expense" olabilir.'
      });
    }

    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'İşlem miktarı sıfırdan büyük geçerli bir sayı olmalıdır.'
      });
    }

    const transactions = readData('transactions');

    // 3. İşlem nesnesini veritabanına ekle
    const newTransaction = {
      _id: generateId(),
      user: req.user._id || req.user.id, // req.user._id jsonDb'den geliyor olabilir
      type,
      category,
      amount: parsedAmount,
      description: description || '',
      date: date ? new Date(date).toISOString() : new Date().toISOString()
    };

    transactions.push(newTransaction);
    writeData('transactions', transactions);

    return res.status(201).json({
      status: 'success',
      message: 'İşlem kaydı başarıyla oluşturuldu.',
      data: {
        transaction: newTransaction
      }
    });
  } catch (error) {
    console.error('[Transaction Controller - Add] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'İşlem kaydı eklenirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Kullanıcının Tüm İşlemlerini Listele (Filtreleme Destekli)
 * @route   GET /api/transactions
 * @access  Private (Korumalı)
 */
const getTransactions = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    let transactions = readData('transactions').filter(t => t.user === userId);

    // Türkçe binlik ayrıcı nokta hatası iyileştirmesi (Self-healing)
    transactions.forEach(tx => {
      if (tx.isInvestment && tx.amount && tx.amount > 0 && tx.amount < 100) {
        tx.amount = tx.amount * 1000;
      }
    });

    // Kategori Filtresi
    if (req.query.category && req.query.category !== 'all') {
      transactions = transactions.filter(t => t.category === req.query.category);
    }

    // Tür Filtresi (Gelir/Gider)
    if (req.query.type && req.query.type !== 'all') {
      transactions = transactions.filter(t => t.type === req.query.type);
    }

    // Arama Filtresi (Açıklama alanında)
    if (req.query.search) {
      const searchLower = req.query.search.toLowerCase();
      transactions = transactions.filter(t => 
        (t.description && t.description.toLowerCase().includes(searchLower)) ||
        t.category.toLowerCase().includes(searchLower)
      );
    }

    // Tarihe göre sırala (En yeni işlem en üstte)
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    return res.status(200).json({
      status: 'success',
      results: transactions.length,
      transactions, // Frontend app.js directly reads transactions at the root of the response
      data: {
        transactions
      }
    });
  } catch (error) {
    console.error('[Transaction Controller - Get] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'İşlemler listelenirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    İşlem Sil
 * @route   DELETE /api/transactions/:id
 * @access  Private (Korumalı)
 */
const deleteTransaction = async (req, res) => {
  try {
    const transactionId = req.params.id;
    const userId = req.user._id || req.user.id;
    const transactions = readData('transactions');

    // 1. İşlemi bul
    const transactionIndex = transactions.findIndex(t => t._id === transactionId);
    if (transactionIndex === -1) {
      return res.status(404).json({
        status: 'fail',
        message: 'Belirtilen kimliğe sahip bir işlem bulunamadı.'
      });
    }

    // 2. Güvenlik Kontrolü: İşlem gerçekten bu kullanıcıya mı ait?
    if (transactions[transactionIndex].user !== userId) {
      return res.status(401).json({
        status: 'fail',
        message: 'Yetkisiz işlem! Başka bir kullanıcının kaydını silemezsiniz.'
      });
    }

    // 3. İşlemi sil
    const transaction = transactions[transactionIndex];
    transactions.splice(transactionIndex, 1);
    writeData('transactions', transactions);

    // Eğer bu bir yatırım işlemiyse, ilgili yatırımı da sil
    if (transaction.isInvestment || transaction.investmentId) {
      try {
        const targetInvId = transaction.investmentId || transaction._id;
        const investments = readData('investments');
        const invIndex = investments.findIndex(i => i._id === targetInvId);
        if (invIndex !== -1) {
          investments.splice(invIndex, 1);
          writeData('investments', investments);
        }
      } catch (err) {
        console.warn('[Transaction Controller - Delete] İlgili yatırım silinemedi:', err.message);
      }
    }

    return res.status(200).json({
      status: 'success',
      message: 'Gelir/gider kaydı başarıyla silindi.'
    });
  } catch (error) {
    console.error('[Transaction Controller - Delete] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'İşlem silinirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Aylık Kategori Bazlı Gelir/Gider Analizi ve İstatistikleri
 * @route   GET /api/transactions/analysis
 * @access  Private (Korumalı)
 */
const getTransactionAnalysis = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const transactions = readData('transactions').filter(t => t.user === userId);

    // Türkçe binlik ayrıcı nokta hatası iyileştirmesi (Self-healing)
    transactions.forEach(tx => {
      if (tx.isInvestment && tx.amount && tx.amount > 0 && tx.amount < 100) {
        tx.amount = tx.amount * 1000;
      }
    });

    let totalIncome = 0;
    let totalExpense = 0;

    // Kategoriye göre harcama dağılımı
    const expenseByCategory = {};
    const incomeByCategory = {};

    // Son 6 ayın trend verileri için hazırlık
    const monthlyTrend = {};

    // Kategori toplamları nesnesi (tüm harcama kategorileri için, frontend Doughnut grafik beklentisi)
    const categoryTotals = {
      'Market': 0,
      'Fatura': 0,
      'Maaş': 0,
      'Eğitim': 0,
      'Eğlence': 0,
      'Ulaşım': 0,
      'Yatırım': 0,
      'Diğer': 0
    };

    transactions.forEach(t => {
      const amount = t.amount;
      const type = t.type;
      const category = t.category;

      // 1. Toplam Gelir/Gider hesapla
      if (type === 'income') {
        totalIncome += amount;
        incomeByCategory[category] = (incomeByCategory[category] || 0) + amount;
      } else if (type === 'expense') {
        totalExpense += amount;
        expenseByCategory[category] = (expenseByCategory[category] || 0) + amount;
        
        // categoryTotals nesnesini doldur
        if (categoryTotals[category] !== undefined) {
          categoryTotals[category] += amount;
        } else {
          categoryTotals['Diğer'] += amount;
        }
      }

      // 2. Aylık Gelir/Gider Trendini ayıkla (Örn: "2026-03")
      if (t.date) {
        const dateObj = new Date(t.date);
        const yearMonth = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyTrend[yearMonth]) {
          monthlyTrend[yearMonth] = { income: 0, expense: 0 };
        }
        
        if (type === 'income') {
          monthlyTrend[yearMonth].income += amount;
        } else if (type === 'expense') {
          monthlyTrend[yearMonth].expense += amount;
        }
      }
    });

    // Net Bakiye ve Tasarruf oranı
    const netBalance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? (Math.max(0, totalIncome - totalExpense) / totalIncome) * 100 : 0;

    // En yüksek harcama yapılan kategori bul
    let highestExpenseCategory = 'Yok';
    let highestExpenseAmount = 0;

    Object.keys(expenseByCategory).forEach(cat => {
      if (expenseByCategory[cat] > highestExpenseAmount) {
        highestExpenseAmount = expenseByCategory[cat];
        highestExpenseCategory = cat;
      }
    });

    // Format trend verileri (frontend grafikleri için dizi formatına çevir)
    const trendData = Object.keys(monthlyTrend)
      .sort()
      .map(month => ({
        month,
        income: monthlyTrend[month].income,
        expense: monthlyTrend[month].expense,
        savings: Math.max(0, monthlyTrend[month].income - monthlyTrend[month].expense)
      }));

    // Dinamik Öneriler oluşturma (frontend /analysis görünümü için)
    const suggestions = [];
    if (totalIncome === 0) {
      suggestions.push({
        type: 'info',
        icon: 'fa-circle-info',
        message: 'Sistemde henüz kayıtlı bir geliriniz bulunmuyor. Gelir durumunuzu görmek için lütfen bütçe formundan bir gelir ekleyin.'
      });
    } else if (savingsRate >= 20) {
      suggestions.push({
        type: 'success',
        icon: 'fa-circle-check',
        message: `Tebrikler! Aylık bütçeniz son derece sağlıklı. Gelirinizin %${Math.round(savingsRate)}'ini biriktirerek harika bir finansal sağlık gösteriyorsunuz.`
      });
    } else if (savingsRate > 0) {
      suggestions.push({
        type: 'warning',
        icon: 'fa-circle-exclamation',
        message: `Tasarruf oranınız %${Math.round(savingsRate)} seviyesinde. Finansal sağlığınız için bu oranı %20 seviyesine yükseltmeye çalışın.`
      });
    } else {
      suggestions.push({
        type: 'danger',
        icon: 'fa-triangle-exclamation',
        message: 'Bütçeniz şu anda ekside! Harcamalarınız gelirlerinizi aşmış durumda. Lütfen harcamalarınızı kontrol altına alıp tasarruf hedefleri belirleyin.'
      });
    }

    // Aylık özet istatistiklerini hesaplama (frontend monthlyStats beklentisi)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const monthlyTransactions = transactions.filter(t => {
      const txDate = new Date(t.date);
      return txDate >= startOfMonth && txDate <= endOfMonth;
    });

    let monthlyIncome = 0;
    let monthlyExpense = 0;
    const monthlyExpensesByCategory = {};

    monthlyTransactions.forEach(t => {
      if (t.type === 'income') {
        monthlyIncome += t.amount;
      } else if (t.type === 'expense') {
        monthlyExpense += t.amount;
        monthlyExpensesByCategory[t.category] = (monthlyExpensesByCategory[t.category] || 0) + t.amount;
      }
    });

    let monthlyTopCategory = 'Harcama Yok';
    let maxMonthlyExpense = 0;
    Object.keys(monthlyExpensesByCategory).forEach(cat => {
      if (monthlyExpensesByCategory[cat] > maxMonthlyExpense) {
        maxMonthlyExpense = monthlyExpensesByCategory[cat];
        monthlyTopCategory = cat;
      }
    });

    const monthlySavings = Math.max(0, monthlyIncome - monthlyExpense);
    const monthlySavingsRate = monthlyIncome > 0 ? Math.round((monthlySavings / monthlyIncome) * 100) : 0;

    const monthlyStats = {
      monthlyIncome,
      monthlyExpense,
      monthlySavingsRate,
      monthlyTopCategory
    };

    return res.status(200).json({
      status: 'success',
      totalIncome,
      totalExpense,
      netBalance,
      savingsRate,
      categoryTotals,
      suggestions,
      monthlyStats,
      data: {
        summary: {
          totalIncome,
          totalExpense,
          netSavings: Math.max(0, totalIncome - totalExpense),
          savingsRate,
          highestExpenseCategory,
          highestExpenseAmount
        },
        expenseByCategory: Object.keys(expenseByCategory).map(cat => ({
          category: cat,
          amount: expenseByCategory[cat]
        })),
        incomeByCategory: Object.keys(incomeByCategory).map(cat => ({
          category: cat,
          amount: incomeByCategory[cat]
        })),
        monthlyTrend: trendData
      }
    });
  } catch (error) {
    console.error('[Transaction Controller - Analysis] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Finansal analiz oluşturulurken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * @desc    Tüm Finansal Verileri CSV Olarak Dışa Aktar (Tarih ve Kategori Filtreli)
 * @route   GET /api/transactions/export
 * @access  Private (Korumalı)
 */
const exportTransactionsCSV = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    let transactions = readData('transactions').filter(t => t.user === userId);

    // Kategori Filtresi
    if (req.query.category && req.query.category !== 'all') {
      transactions = transactions.filter(t => t.category === req.query.category);
    }

    // Tür Filtresi
    if (req.query.type && req.query.type !== 'all') {
      transactions = transactions.filter(t => t.type === req.query.type);
    }

    // Tarihe göre sırala
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // CSV Başlıkları
    let csvContent = 'ID,Tarih,Tur,Kategori,Miktar,Aciklama\n';

    // CSV satırlarını oluştur
    transactions.forEach(t => {
      const id = t._id;
      const date = t.date ? new Date(t.date).toLocaleDateString('tr-TR') : 'Belirtilmemiş';
      const type = t.type === 'income' ? 'Gelir' : 'Gider';
      const category = t.category;
      const amount = t.amount;
      // CSV formatını bozmamak için açıklamadaki çift tırnakları temizle
      const description = t.description ? t.description.replace(/"/g, '""') : '';
      
      csvContent += `${id},"${date}","${type}","${category}",${amount},"${description}"\n`;
    });

    // HTTP başlıklarını ayarla ve CSV'yi indir
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    // Türkçe karakterlerin Excel'de düzgün açılması için UTF-8 BOM ekle
    res.write('\uFEFF');
    res.setHeader('Content-Disposition', 'attachment; filename=fintrack_hesap_dokumu.csv');
    return res.status(200).send(csvContent);

  } catch (error) {
    console.error('[Transaction Controller - Export] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'CSV raporu dışa aktarılırken bir hata oluştu.'
    });
  }
};

/**
 * @desc    Yapay Zeka Destekli Kişiselleştirilmiş Bütçe ve Birikim Önerileri
 * @route   GET /api/transactions/suggestions
 * @access  Private (Korumalı)
 */
const getFinancialSuggestions = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    // 1. Kullanıcının tüm işlemleri ve yatırımlarını çek
    const transactions = readData('transactions').filter(t => t.user === userId);

    // Türkçe binlik ayrıcı nokta hatası iyileştirmesi (Self-healing)
    transactions.forEach(tx => {
      if (tx.isInvestment && tx.amount && tx.amount > 0 && tx.amount < 100) {
        tx.amount = tx.amount * 1000;
      }
    });

    const investments = readData('investments').filter(i => i.user === userId);

    // 2. Temel finansal göstergeleri hesapla
    let totalIncome = 0;
    let totalExpense = 0;
    const expensesByCategory = {};

    transactions.forEach(t => {
      if (t.type === 'income') {
        totalIncome += t.amount;
      } else if (t.type === 'expense') {
        totalExpense += t.amount;
        expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
      }
    });

    const netSavings = Math.max(0, totalIncome - totalExpense);
    const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;
    const expenseRate = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0;

    // 3. Portföy Değerini Hesapla
    let totalPortfolioValue = 0;
    investments.forEach(inv => {
      const amount = Number(inv.amount) || 0;
      const currentPrice = Number(inv.currentPrice) || 0;
      totalPortfolioValue += (amount * currentPrice);
    });

    // 4. Sağlık Skoru (Health Score) Hesaplama
    let healthScore = 70; // Varsayılan puan
    if (totalIncome > 0) {
      if (expenseRate > 90) {
        healthScore = Math.max(10, Math.round(100 - expenseRate));
      } else if (expenseRate > 75) {
        healthScore = Math.round(70 - (expenseRate - 75) * 2);
      } else if (savingsRate >= 30) {
        healthScore = Math.min(100, 85 + Math.round((savingsRate - 20) * 0.5));
      } else if (savingsRate >= 20) {
        healthScore = Math.round(75 + (savingsRate - 10) * 0.5);
      } else {
        healthScore = Math.round(50 + savingsRate);
      }
    } else {
      healthScore = 50; // Gelir yoksa orta seviye başlar
    }

    // 5. Öneri Üretim Mantığı
    const suggestions = [];

    // ÖNERİ 1: Temel Gelir/Gider Dengesi Durumu
    if (totalIncome === 0) {
      suggestions.push({
        id: 'no_income',
        type: 'warning',
        icon: 'fa-circle-exclamation',
        title: 'Gelir Akışı Bulunamadı',
        text: 'Sistemde henüz kayıtlı bir geliriniz bulunmuyor. Finansal durumunuzu analiz edebilmemiz için lütfen gelirlerinizi ekleyin.',
        message: 'Sistemde henüz kayıtlı bir geliriniz bulunmuyor. Finansal durumunuzu analiz edebilmemiz için lütfen gelirlerinizi ekleyin.'
      });
    } else if (expenseRate > 90) {
      suggestions.push({
        id: 'high_expense',
        type: 'danger',
        icon: 'fa-triangle-exclamation',
        title: 'Kritik Harcama Seviyesi',
        text: `Gelirinizin %${expenseRate.toFixed(1)}'ini harcıyorsunuz! Birikim yapabilmek için acilen harcamalarınızı kısmayı ve aylık bütçe sınırları koymayı değerlendirmelisiniz.`,
        message: `Gelirinizin %${expenseRate.toFixed(1)}'ini harcıyorsunuz! Birikim yapabilmek için acilen harcamalarınızı kısmayı ve aylık bütçe sınırları koymayı değerlendirmelisiniz.`
      });
    } else if (savingsRate >= 20) {
      suggestions.push({
        id: 'healthy_savings',
        type: 'success',
        icon: 'fa-circle-check',
        title: 'Mükemmel Birikim Oranı',
        text: `Tebrikler! Gelirinizin %${savingsRate.toFixed(1)}'ini başarıyla tasarruf ediyorsunuz. Bu oran finansal özgürlüğünüz için harika bir adımdır.`,
        message: `Tebrikler! Gelirinizin %${savingsRate.toFixed(1)}'ini başarıyla tasarruf ediyorsunuz. Bu oran finansal özgürlüğünüz için harika bir adımdır.`
      });
    } else {
      suggestions.push({
        id: 'average_savings',
        type: 'info',
        icon: 'fa-circle-info',
        title: 'Tasarrufu Artırma Fırsatı',
        text: `Şu anki tasarruf oranınız %${savingsRate.toFixed(1)}. Finansal sağlığınız için genel kabul görmüş standart olan %20 tasarruf hedefine ulaşmak için gereksiz harcamalarınızı gözden geçirebilirsiniz.`,
        message: `Şu anki tasarruf oranınız %${savingsRate.toFixed(1)}. Finansal sağlığınız için genel kabul görmüş standart olan %20 tasarruf hedefine ulaşmak için gereksiz harcamalarınızı gözden geçirebilirsiniz.`
      });
    }

    // ÖNERİ 2: En Yüksek Harcama Kategorisi Analizi
    let highestCat = '';
    let highestAmt = 0;
    Object.keys(expensesByCategory).forEach(cat => {
      if (expensesByCategory[cat] > highestAmt) {
        highestAmt = expensesByCategory[cat];
        highestCat = cat;
      }
    });

    if (highestCat && totalExpense > 0) {
      const catRate = (highestAmt / totalExpense) * 100;
      if (catRate >= 35) {
        suggestions.push({
          id: 'category_heavy',
          type: 'warning',
          icon: 'fa-tags',
          title: `Yoğun Harcama Alanı: ${highestCat}`,
          text: `Toplam giderlerinizin %${catRate.toFixed(1)}'i sadece "${highestCat}" kategorisine ait. Bu alandaki harcamalarınızı bütçe sınırları belirleyerek optimize edebilirsiniz.`,
          message: `Toplam giderlerinizin %${catRate.toFixed(1)}'i sadece "${highestCat}" kategorisine ait. Bu alandaki harcamalarınızı bütçe sınırları belirleyerek optimize edebilirsiniz.`
        });
      }
    }

    // ÖNERİ 3: Yatırım ve Enflasyondan Korunma Önerisi
    if (totalIncome > 0 && totalPortfolioValue === 0) {
      suggestions.push({
        id: 'no_investments',
        type: 'info',
        icon: 'fa-wallet',
        title: 'Birikimlerinizi Değerlendirin',
        text: 'Birikimlerinizin enflasyon karşısında değer kaybetmemesi için paranızı altın, döviz veya hisse senedi gibi yatırım araçlarında değerlendirmeyi düşünebilirsiniz.',
        message: 'Birikimlerinizin enflasyon karşısında değer kaybetmemesi için paranızı altın, döviz veya hisse senedi gibi yatırım araçlarında değerlendirmeyi düşünebilirsiniz.'
      });
    } else if (totalPortfolioValue > 0 && totalPortfolioValue < netSavings * 2) {
      suggestions.push({
        id: 'low_portfolio',
        type: 'info',
        icon: 'fa-chart-line',
        title: 'Portföyünüzü Güçlendirin',
        text: 'Birikim oranınıza kıyasla yatırım portföyünüzün büyüklüğü biraz düşük görünüyor. Düzenli yatırımlarla geleceğe daha güvenli hazırlanabilirsiniz.',
        message: 'Birikim oranınıza kıyasla yatırım portföyünüzün büyüklüğü biraz düşük görünüyor. Düzenli yatırımlarla geleceğe daha güvenli hazırlanabilirsiniz.'
      });
    } else if (totalPortfolioValue >= 10000) {
      suggestions.push({
        id: 'strong_portfolio',
        type: 'success',
        icon: 'fa-vault',
        title: 'Aktif Portföy Yönetimi',
        text: `Portföyünüzün toplam değeri ${totalPortfolioValue.toLocaleString('tr-TR')} TL seviyesinde. Yatırımlarınızı çeşitlendirerek riskleri dağıtmayı ihmal etmeyin.`,
        message: `Portföyünüzün toplam değeri ${totalPortfolioValue.toLocaleString('tr-TR')} TL seviyesinde. Yatırımlarınızı çeşitlendirerek riskleri dağıtmayı ihmal etmeyin.`
      });
    }

    // ÖNERİ 4: Acil Durum Fonu Önerisi
    const averageMonthlyExpense = totalExpense / 3 || totalExpense; // 3 aylık ortalama yoksa direkt toplam
    if (averageMonthlyExpense > 0) {
      const emergencyFundTarget = averageMonthlyExpense * 6;
      suggestions.push({
        id: 'emergency_fund',
        type: 'info',
        icon: 'fa-piggy-bank',
        title: 'Acil Durum Fonu Hedefi',
        text: `Beklenmedik durumlara karşı kendinizi güvenceye almak için yaklaşık ${(emergencyFundTarget).toLocaleString('tr-TR')} TL değerinde (6 aylık gideriniz kadar) bir acil durum fonu oluşturmanızı öneririz.`,
        message: `Beklenmedik durumlara karşı kendinizi güvenceye almak için yaklaşık ${(emergencyFundTarget).toLocaleString('tr-TR')} TL değerinde (6 aylık gideriniz kadar) bir acil durum fonu oluşturmanızı öneririz.`
      });
    }

    return res.status(200).json({
      status: 'success',
      data: {
        healthScore,
        suggestions
      }
    });
  } catch (error) {
    console.error('[Transaction Controller - Suggestions] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Finansal bütçe önerileri hesaplanırken bir hata oluştu.'
    });
  }
};

module.exports = {
  addTransaction,
  getTransactions,
  deleteTransaction,
  getTransactionAnalysis,
  exportTransactionsCSV,
  getFinancialSuggestions
};
