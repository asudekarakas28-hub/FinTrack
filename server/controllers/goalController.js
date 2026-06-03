const { readData, writeData } = require('../utils/jsonDb');

/**
 * Kullanıcı Bütçe Hedeflerini ve Başarı Rozetlerini Getirir
 */
exports.getGoalsAndAchievements = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const goals = readData('goals');

    // 1. Kullanıcının hedeflerini çek, yoksa oluştur
    let goal = goals.find(g => g.user === userId);
    
    if (!goal) {
      goal = {
        user: userId,
        monthlySavingsTarget: 0,
        monthlyInvestmentTarget: 0,
        monthlySpendingLimit: 0,
        updatedAt: new Date().toISOString()
      };
      goals.push(goal);
      writeData('goals', goals);
    }

    // 2. Bu ayki işlem verilerini hesapla (Tasarruf ve Harcama İlerlemesi için)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Kullanıcının tüm işlemlerini çek
    const transactions = readData('transactions').filter(t => t.user === userId);
    
    // Türkçe binlik ayrıcı nokta hatası iyileştirmesi (Self-healing)
    transactions.forEach(tx => {
      if (tx.isInvestment && tx.amount && tx.amount > 0 && tx.amount < 100) {
        tx.amount = tx.amount * 1000;
      }
    });

    // Aylık işlemleri ayıkla
    const monthlyTransactions = transactions.filter(t => {
      const txDate = new Date(t.date);
      return txDate >= startOfMonth && txDate <= endOfMonth;
    });

    let monthlyIncome = 0;
    let monthlyExpense = 0;

    monthlyTransactions.forEach(t => {
      if (t.type === 'income') monthlyIncome += t.amount;
      else if (t.type === 'expense') monthlyExpense += t.amount;
    });

    const monthlySavings = Math.max(0, monthlyIncome - monthlyExpense);
    const monthlySavingsRate = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 0;

    // 3. Portföy Yatırım Değerlerini Hesapla (Yatırım İlerlemesi ve Rozet için)
    const investments = readData('investments').filter(i => i.user === userId);
    let totalPortfolioValue = 0;
    investments.forEach(inv => {
      totalPortfolioValue += (inv.amount * inv.currentPrice);
    });

    // 4. Başarı Rozetlerini (Achievements) Dinamik Hesapla
    const badges = [];

    // Rozet 1: Hoş Geldiniz Rozeti (Her kayıtlı kullanıcı alır)
    badges.push({
      id: 'welcome',
      title: 'İlk Adım',
      description: 'FinTrack finansal takip dünyasına hoş geldiniz!',
      icon: 'icon-welcome',
      unlocked: true,
      isUnlocked: true, // Frontend expects isUnlocked
      unlockedAt: req.user.createdAt || new Date().toISOString()
    });

    // Rozet 2: Tasarruf Ustadı (Tasarruf oranı %30 veya daha yüksekse)
    const isSavingsMaster = monthlySavingsRate >= 30 && monthlyIncome > 0;
    badges.push({
      id: 'savings_master',
      title: 'Tasarruf Ustası',
      description: 'Aylık gelirinin %30 veya daha fazlasını tasarruf et.',
      icon: 'icon-savings',
      unlocked: isSavingsMaster,
      isUnlocked: isSavingsMaster, // Frontend expects isUnlocked
      unlockedAt: isSavingsMaster ? new Date().toISOString() : null
    });

    // Rozet 3: Bilinçli Harcayıcı (Harcama limiti aşılmadıysa ve harcama limiti 0'dan büyükse)
    const hasSpendingLimit = goal.monthlySpendingLimit > 0;
    const isConsciousSpender = hasSpendingLimit && monthlyExpense <= goal.monthlySpendingLimit;
    badges.push({
      id: 'conscious_spender',
      title: 'Bilinçli Harcayıcı',
      description: 'Belirlediğin aylık harcama limitinin altında kal.',
      icon: 'icon-spender',
      unlocked: isConsciousSpender,
      isUnlocked: isConsciousSpender, // Frontend expects isUnlocked
      unlockedAt: isConsciousSpender ? new Date().toISOString() : null
    });

    // Rozet 4: Portföy Mimarı (Yatırım portföy toplamı 10,000 TL ve üstü ise)
    const isPortfolioArchitect = totalPortfolioValue >= 10000;
    badges.push({
      id: 'portfolio_architect',
      title: 'Portföy Mimarı',
      description: 'Toplam yatırım portföy değerini 10,000 TL veya üzerine çıkar.',
      icon: 'icon-architect',
      unlocked: isPortfolioArchitect,
      isUnlocked: isPortfolioArchitect, // Frontend expects isUnlocked
      unlockedAt: isPortfolioArchitect ? new Date().toISOString() : null
    });

    // 5. İlerleme Göstergelerini (Progress Indicators) Hesapla
    const progress = {
      // Tasarruf İlerlemesi
      savings: {
        current: monthlySavings,
        target: goal.monthlySavingsTarget,
        percentage: goal.monthlySavingsTarget > 0 ? Math.min(100, (monthlySavings / goal.monthlySavingsTarget) * 100) : 0
      },
      // Yatırım İlerlemesi
      investment: {
        current: totalPortfolioValue,
        target: goal.monthlyInvestmentTarget,
        percentage: goal.monthlyInvestmentTarget > 0 ? Math.min(100, (totalPortfolioValue / goal.monthlyInvestmentTarget) * 100) : 0
      },
      // Harcama İlerlemesi (app.js expects spending)
      spending: {
        current: monthlyExpense,
        target: goal.monthlySpendingLimit,
        percentage: goal.monthlySpendingLimit > 0 ? (monthlyExpense / goal.monthlySpendingLimit) * 100 : 0
      },
      // Harcama Limiti Durumu
      spendingLimit: {
        current: monthlyExpense,
        target: goal.monthlySpendingLimit,
        percentage: goal.monthlySpendingLimit > 0 ? Math.min(100, (monthlyExpense / goal.monthlySpendingLimit) * 100) : 0,
        isExceeded: hasSpendingLimit && monthlyExpense > goal.monthlySpendingLimit
      }
    };

    return res.status(200).json({
      status: 'success',
      data: {
        goal: {
          monthlySavingsTarget: goal.monthlySavingsTarget,
          monthlyInvestmentTarget: goal.monthlyInvestmentTarget,
          monthlySpendingLimit: goal.monthlySpendingLimit,
          updatedAt: goal.updatedAt
        },
        progress,
        badges
      }
    });

  } catch (error) {
    console.error('[Goal Controller - Get] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Hedefler ve başarımlar yüklenirken sunucu tarafında bir hata oluştu.'
    });
  }
};

/**
 * Kullanıcı Bütçe Hedeflerini Günceller (Veya yoksa oluşturur)
 */
exports.updateGoals = async (req, res) => {
  const { monthlySavingsTarget, monthlyInvestmentTarget, monthlySpendingLimit } = req.body;

  try {
    const userId = req.user._id || req.user.id;
    const goals = readData('goals');
    
    let goalIndex = goals.findIndex(g => g.user === userId);

    const goalData = {
      monthlySavingsTarget: Number(monthlySavingsTarget) || 0,
      monthlyInvestmentTarget: Number(monthlyInvestmentTarget) || 0,
      monthlySpendingLimit: Number(monthlySpendingLimit) || 0,
      updatedAt: new Date().toISOString()
    };

    if (goalIndex !== -1) {
      // Hedefleri Güncelle
      goals[goalIndex] = { ...goals[goalIndex], ...goalData };
    } else {
      // Yeni Hedef Oluştur
      goals.push({
        user: userId,
        ...goalData
      });
      goalIndex = goals.length - 1;
    }

    writeData('goals', goals);

    return res.status(200).json({
      status: 'success',
      message: 'Finansal hedefler başarıyla güncellendi.',
      data: {
        goal: {
          monthlySavingsTarget: goals[goalIndex].monthlySavingsTarget,
          monthlyInvestmentTarget: goals[goalIndex].monthlyInvestmentTarget,
          monthlySpendingLimit: goals[goalIndex].monthlySpendingLimit
        }
      }
    });

  } catch (error) {
    console.error('[Goal Controller - Update] Hatası:', error.message);
    return res.status(500).json({
      status: 'error',
      message: 'Hedefler güncellenirken sunucu tarafında bir hata oluştu.'
    });
  }
};
