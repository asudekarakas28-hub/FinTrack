document.addEventListener('DOMContentLoaded', () => {
  // Sayfa açılır açılmaz temayı hafızadan yükle (Göz kırpmayı engeller)
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
  }

  console.log('[FinTrack] Akıllı Finans Yönetimi Arayüzü Yüklendi.');

  // PDF raporu için global font değişkenleri
  window.robotoFontRegular = null;
  window.robotoFontMedium = null;

  // Roboto yazı tiplerini arka planda cdnjs'den yükle (CORS desteklidir)
  async function preloadFonts() {
    try {
      const regUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.4/fonts/Roboto/Roboto-Regular.ttf';
      const medUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.4/fonts/Roboto/Roboto-Medium.ttf';

      const [regRes, medRes] = await Promise.all([
        fetch(regUrl),
        fetch(medUrl)
      ]);

      if (regRes.ok && medRes.ok) {
        const [regBuffer, medBuffer] = await Promise.all([
          regRes.arrayBuffer(),
          medRes.arrayBuffer()
        ]);

        window.robotoFontRegular = arrayBufferToBase64(regBuffer);
        window.robotoFontMedium = arrayBufferToBase64(medBuffer);
        console.log('[FinTrack] PDF raporu için Roboto yazı tipleri başarıyla yüklendi.');
      }
    } catch (err) {
      console.warn('[FinTrack] Yazı tipi yükleme hatası (çevrimdışı mod veya CDN erişim hatası):', err);
    }
  }

  // ArrayBuffer'ı btoa ile Base64 string'e dönüştür
  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  // Yazı tiplerini arka planda hemen yüklemeye başla
  preloadFonts();

  // ==========================================
  // 1. ARAYÜZ VE DOM ELEMENTLERİ
  // ==========================================
  
  // Ekranlar (Screens)
  const loginScreen = document.getElementById('login-screen');
  const registerScreen = document.getElementById('register-screen');
  const dashboardScreen = document.getElementById('dashboard-screen');

  // Formlar
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  // Linkler ve Butonlar
  const linkToRegister = document.getElementById('link-to-register');
  const linkToLogin = document.getElementById('link-to-login');
  const btnLogout = document.getElementById('btn-logout');

  // Dinamik Veri Alanları
  const userDisplayName = document.getElementById('user-display-name');
  const headerUserName = document.getElementById('header-user-name');
  const headerAvatar = document.getElementById('header-avatar');
  const userProfileHeader = document.getElementById('user-profile-header');

  // Sistem Durumu Elementleri
  const serverStatusDot = document.getElementById('server-status-dot');
  const serverStatusText = document.getElementById('server-status-text');
  const compactApiStatus = document.getElementById('compact-api-status');

  // Toast Container
  const toastContainer = document.getElementById('toast-container');

  // Gelir/Gider DOM Elemanları
  const netBalanceValue = document.getElementById('net-balance-value');
  const netBalanceStatus = document.getElementById('net-balance-status');
  const totalIncomeValue = document.getElementById('total-income-value');
  const totalExpenseValue = document.getElementById('total-expense-value');
  const transactionForm = document.getElementById('transaction-form');
  const txListContainer = document.getElementById('tx-list-container');
  const txCounterText = document.getElementById('tx-counter-text');

  // Analiz DOM Elemanları
  const savingsRateValue = document.getElementById('savings-rate-value');
  const savingsRateStatus = document.getElementById('savings-rate-status');
  const suggestionsListContainer = document.getElementById('suggestions-list-container');

  // Yatırım Takip Sistemi DOM Elemanları
  const tabBudget = document.getElementById('tab-budget');
  const tabInvestment = document.getElementById('tab-investment');
  const budgetView = document.getElementById('budget-view');
  const investmentView = document.getElementById('investment-view');
  
  // Gelişmiş Analiz DOM Elemanları
  const tabAnalysis = document.getElementById('tab-analysis');
  const analysisView = document.getElementById('analysis-view');
  const monthlyIncomeValue = document.getElementById('monthly-income-value');
  const monthlyExpenseValue = document.getElementById('monthly-expense-value');
  const monthlySavingsValue = document.getElementById('monthly-savings-value');
  const monthlySavingsStatus = document.getElementById('monthly-savings-status');
  const monthlySavingsCard = document.getElementById('monthly-savings-card');
  const monthlyTopCatValue = document.getElementById('monthly-top-cat-value');
  const monthlyTopCatStatus = document.getElementById('monthly-top-cat-status');
  const monthlyTopCatIcon = document.getElementById('monthly-top-cat-icon');
  
  const analysisTimeframe = document.getElementById('analysis-timeframe');
  const analysisCategory = document.getElementById('analysis-category');
  const analysisSearchInput = document.getElementById('analysis-search-input');
  const btnExportPdf = document.getElementById('btn-export-pdf');
  
  const analysisTxCounterText = document.getElementById('analysis-tx-counter-text');
  const analysisTableContainer = document.getElementById('analysis-table-container');

  // Grafik Nesneleri (Mükerrer çizim hatalarını önlemek için)
  let analysisCategoryChart = null;
  let analysisCompareChart = null;
  
  // Gelişmiş Ayarlar & Tema DOM Elemanları
  const tabGoals = document.getElementById('tab-goals');
  const goalsView = document.getElementById('goals-view');
  const goalsForm = document.getElementById('goals-form');
  const goalSavingsInput = document.getElementById('goal-savings');
  const goalInvestmentInput = document.getElementById('goal-investment');
  const goalSpendingInput = document.getElementById('goal-spending');
  
  const tabSettings = document.getElementById('tab-settings');
  const settingsView = document.getElementById('settings-view');
  const settingsName = document.getElementById('settings-name');
  const settingsEmail = document.getElementById('settings-email');
  const settingsOldPassword = document.getElementById('settings-old-password');
  const settingsNewPassword = document.getElementById('settings-new-password');
  const settingsConfirmPassword = document.getElementById('settings-confirm-password');
  
  const settingsDisplayName = document.getElementById('settings-display-name');
  const settingsDisplayEmail = document.getElementById('settings-display-email');
  const settingsAvatarCircle = document.getElementById('settings-avatar-circle');
  
  const settingsProfileForm = document.getElementById('settings-profile-form');
  const settingsSecurityForm = document.getElementById('settings-security-form');
  
  const btnThemeDark = document.getElementById('btn-theme-dark');
  const btnThemeLight = document.getElementById('btn-theme-light');
  
  const investmentForm = document.getElementById('investment-form');
  const invListContainer = document.getElementById('inv-list-container');
  const invCounterText = document.getElementById('inv-counter-text');
  
  const invTotalValue = document.getElementById('inv-total-value');
  const invTotalCost = document.getElementById('inv-total-cost');
  const invTotalProfit = document.getElementById('inv-total-profit');
  const invTotalProfitPercentage = document.getElementById('inv-total-profit-percentage');
  const invTotalProfitCard = document.getElementById('inv-total-profit-card');
  const invTotalProfitIcon = document.getElementById('inv-total-profit-icon');

  // Stock specific labels, preview elements
  const invNameLabel = document.getElementById('inv-name-label');
  const invAmountLabel = document.getElementById('inv-amount-label');
  const invPreviewBox = document.getElementById('inv-preview-box');
  const invPreviewText = document.getElementById('inv-preview-text');
  const invStockSelect = document.getElementById('inv-stock-select');

  // Example stock prices
  const STOCK_PRICES = {
    'GARAN': 30.00,
    'ASELS': 142.00,
    'THYAO': 318.00,
    'TUPRS': 164.50,
    'AKBNK': 52.50,
    'EREGL': 48.20,
    'BIMAS': 485.00,
    'KCHOL': 210.00,
    'SASA': 43.50
  };

  // Canlı Döviz ve Gram Altın Kurları (Yerel Önbellek)
  let MARKET_RATES = {
    'GOLD': 4352.00,
    'USD': 39.00,
    'EUR': 44.00
  };


  // Son Profesyonel Dokunuşlar DOM Elemanları
  const headerDateTime = document.getElementById('header-date-time');
  const liveTimeText = document.getElementById('live-time-text');
  const todayNetFlow = document.getElementById('today-net-flow');
  const todayTxCount = document.getElementById('today-tx-count');
  const todayHealthStatus = document.getElementById('today-health-status');

  // API Bağlantı Adresleri
  const BASE_URL = 'http://localhost:5000/api';

  // Grafik Nesneleri (Mükerrer çizim hatalarını önlemek için)
  let categoryChartInstance = null;
  let compareChartInstance = null;

  // ==========================================
  // 2. YARDIMCI FONKSİYONLAR (UTIL FUNCTIONS)
  // ==========================================

  /**
   * Sayı Artış Animasyonu (Count-Up Helper)
   */
  function animateValue(element, start, end, duration = 800, formatFn = null) {
    if (!element) return;
    if (isNaN(end)) {
      element.textContent = formatFn ? formatFn(end) : end;
      return;
    }

    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easedProgress = progress * (2 - progress); // easeOutQuad
      const current = start + easedProgress * (end - start);
      
      element.textContent = formatFn ? formatFn(current) : Math.floor(current).toString();
      
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        element.textContent = formatFn ? formatFn(end) : end;
      }
    };
    window.requestAnimationFrame(step);
  }

  /**
   * Kartın İçindeki Mevcut Sayıyı Ayıkla
   */
  function parseCardValue(element) {
    if (!element || !element.textContent) return 0;
    const text = element.textContent.replace(/[^\d.,-]/g, '').trim();
    if (!text) return 0;
    const cleanText = text.replace(/\./g, '').replace(/,/g, '.');
    const parsed = parseFloat(cleanText);
    return isNaN(parsed) ? 0 : parsed;
  }

  /**
   * PDF üretirken Türkçe karakter ve para birimi sembollerini encoding hatası olmadan yazdırabilmek için temizleme/dönüştürme yardımcısı.
   * Eğer Unicode font yüklendiyse metni olduğu gibi bırakır, Helvetica fallback modunda ise Türkçe harfleri ve ₺ sembolünü dönüştürür.
   */
  function makeTextSafeForPDF(text, hasUnicode = false) {
    if (!text) return '';
    if (hasUnicode) return text;

    // Helvetica fallback modu: ₺ -> TL ve Türkçe karakter temizliği
    return text
      .replace(/₺/g, 'TL')
      .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
      .replace(/ş/g, 's').replace(/Ş/g, 'S')
      .replace(/ı/g, 'i').replace(/İ/g, 'I');
  }

  /**
   * PDF dokümanının font tipini ve boyutunu ayarlar.
   */
  function setPdfFont(doc, style = 'normal', size = 9, hasUnicode = false) {
    if (hasUnicode) {
      doc.setFont('Roboto', style === 'bold' ? 'bold' : 'normal');
    } else {
      doc.setFont('helvetica', style);
    }
    doc.setFontSize(size);
  }

  /**
   * Gerçek Zamanlı Saat & Tarih Göstergesi
   */
  function startLiveClock() {
    const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const months = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ];

    function updateClock() {
      if (!liveTimeText) return;
      const now = new Date();
      const dayName = days[now.getDay()];
      const monthName = months[now.getMonth()];
      const day = now.getDate();
      const year = now.getFullYear();
      
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');

      liveTimeText.textContent = `${day} ${monthName} ${year}, ${dayName} | ${hours}:${minutes}:${seconds}`;
    }

    updateClock();
    setInterval(updateClock, 1000);
  }
  
  // Saati Başlat
  startLiveClock();


  /**
   * Bildirim Balonu (Toast) Göster
   * @param {string} message - Bildirim mesajı
   * @param {string} type - 'success', 'error', 'info'
   */
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'fa-circle-info toast-info-icon';
    if (type === 'success') icon = 'fa-circle-check toast-success-icon';
    if (type === 'error') icon = 'fa-circle-xmark toast-error-icon';

    toast.innerHTML = `
      <i class="fa-solid ${icon}"></i>
      <span>${message}</span>
    `;

    toastContainer.appendChild(toast);

    // 3.5 saniye sonra kaldır
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3500);
  }

  /**
   * Ekranlar Arası Geçiş Yap
   * @param {string} screenId - Gösterilecek ekranın adı ('login', 'register', 'dashboard')
   */
  function switchScreen(screenId) {
    // Tüm ekranları gizle
    loginScreen.classList.add('hidden');
    registerScreen.classList.add('hidden');
    dashboardScreen.classList.add('hidden');

    // Animasyonların her geçişte tetiklenmesi için sınıfları sıfırla
    loginScreen.classList.remove('fade-in-up');
    registerScreen.classList.remove('fade-in-up');
    dashboardScreen.classList.remove('fade-in-up');

    // Hedef ekranı göster
    let target = null;
    if (screenId === 'login') {
      target = loginScreen;
    } else if (screenId === 'register') {
      target = registerScreen;
    } else if (screenId === 'dashboard') {
      target = dashboardScreen;
    }

    if (target) {
      target.classList.remove('hidden');
      // DOM reflow tetikleyerek animasyonu yeniden başlatır
      void target.offsetWidth;
      target.classList.add('fade-in-up');
    }
  }

  /**
   * Kullanıcı İsminin Baş Harflerini Avatar Yap
   * @param {string} name - Ad Soyad
   */
  function setAvatar(name) {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
  }

  // ==========================================
  // 3. SİSTEM DURUM DENETİMİ (HEALTH CHECK)
  // ==========================================

  async function checkSystemHealth() {
    try {
      const response = await fetch(`${BASE_URL}/health`);
      if (response.ok) {
        const data = await response.json();
        
        // Header durumu yeşile dönsün
        serverStatusDot.className = 'status-dot success';
        serverStatusText.textContent = 'Sunucu Aktif';

        // Compact durum kartları (Giriş ekranındaki)
        compactApiStatus.textContent = 'Aktif';
        compactApiStatus.className = 'status-ok';
      } else {
        throw new Error();
      }
    } catch (error) {
      // Hata durumu
      serverStatusDot.className = 'status-dot danger';
      serverStatusText.textContent = 'Bağlantı Kesildi';
      
      compactApiStatus.textContent = 'Çevrimdışı';
      compactApiStatus.className = 'status-err';
    }
  }

  // Durumu kontrol et
  checkSystemHealth();
  setInterval(checkSystemHealth, 15000); // 15 saniyede bir durumu sorgula

  // ==========================================
  // 4. KULLANICI İŞLEMLERİ VE OTURUM YÖNETİMİ
  // ==========================================

  /**
   * Tam Ekran Yükleyiciyi Gizle (UX Geliştirmesi)
   */
  function hideAppLoader() {
    const loader = document.getElementById('app-loader');
    if (loader) {
      setTimeout(() => {
        loader.classList.add('fade-out');
      }, 500); // Pürüzsüz geçiş için 500ms sunum süresi sunar
    }
  }

  /**
   * Aktif Oturumu Kontrol Et (Token Doğrulama)
   */
  async function checkActiveSession() {
    const token = localStorage.getItem('token');
    if (!token) {
      // Token yoksa giriş ekranını göster
      switchScreen('login');
      userProfileHeader.classList.add('hidden');
      document.querySelector('.system-status').classList.remove('hidden');
      if (headerDateTime) headerDateTime.classList.add('hidden');
      hideAppLoader();
      return;
    }

    try {
      // API'ye token ile istek gönder
      const response = await fetch(`${BASE_URL}/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const user = data.user;

        // Dashboard verilerini güncelle
        userDisplayName.textContent = user.name;
        headerUserName.textContent = user.name;
        headerAvatar.textContent = setAvatar(user.name);
        
        // Header'daki profili göster, teknik sunucu durumunu gizle (UX geliştirmesi)
        userProfileHeader.classList.remove('hidden');
        document.querySelector('.system-status').classList.add('hidden');
        if (headerDateTime) headerDateTime.classList.remove('hidden');

        // Tarih kutusunu bugüne ayarla
        const txDateInput = document.getElementById('tx-date');
        if (txDateInput) {
          txDateInput.value = new Date().toISOString().split('T')[0];
        }

        const invDateInput = document.getElementById('inv-date');
        if (invDateInput) {
          invDateInput.value = new Date().toISOString().split('T')[0];
        }

        // Kullanıcının gelir/gider listesini çek ve ekrana çiz
        fetchAndRenderTransactions();

        // Dashboard ekranına yönlendir
        switchScreen('dashboard');
        console.log('[FinTrack] Oturum başarıyla doğrulandı:', user.email);
      } else {
        // Token geçersizse temizle ve girişe yönlendir
        localStorage.removeItem('token');
        switchScreen('login');
        userProfileHeader.classList.add('hidden');
        document.querySelector('.system-status').classList.remove('hidden');
        if (headerDateTime) headerDateTime.classList.add('hidden');
      }
    } catch (error) {
      console.error('[FinTrack] Oturum kontrolü başarısız:', error);
      // Ağ hatası vb. durumlarında yine de girişi gösterelim
      switchScreen('login');
      userProfileHeader.classList.add('hidden');
      document.querySelector('.system-status').classList.remove('hidden');
      if (headerDateTime) headerDateTime.classList.add('hidden');
    } finally {
      hideAppLoader();
    }
  }

  // ==========================================
  // 4.1. GELİR/GİDER VERİ YÖNETİMİ (TRANSACTIONS)
  // ==========================================

  // Para Birimi Biçimlendirme Yardımcısı
  function formatCurrency(value) {
    return '₺' + value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Kategori İkon Seçici
  function getCategoryIcon(category) {
    const icons = {
      'Market': 'fa-cart-shopping',
      'Fatura': 'fa-file-invoice-dollar',
      'Maaş': 'fa-wallet',
      'Eğitim': 'fa-graduation-cap',
      'Eğlence': 'fa-icons',
      'Ulaşım': 'fa-car',
      'Yatırım': 'fa-chart-line',
      'Diğer': 'fa-receipt'
    };
    return icons[category] || 'fa-receipt';
  }

  /**
   * Gelir ve Giderleri API'den Çek ve Dashboard'u Güncelle
   */
  async function fetchAndRenderTransactions() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      // API'den işlemleri getir
      const response = await fetch(`${BASE_URL}/transactions`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('İşlemler yüklenemedi.');

      const data = await response.json();
      const transactions = data.transactions || [];

      // Türkçe binlik ayrıcı nokta hatası iyileştirmesi (Self-healing)
      transactions.forEach(tx => {
        if (tx.isInvestment && tx.amount && tx.amount > 0 && tx.amount < 100) {
          tx.amount = tx.amount * 1000;
        }
      });

      // 1. Dinamik Bakiye Hesaplama
      let totalIncome = 0;
      let totalExpense = 0;

      transactions.forEach(tx => {
        if (tx.type === 'income') {
          totalIncome += tx.amount;
        } else if (tx.type === 'expense') {
          totalExpense += tx.amount;
        }
      });

      const netBalance = totalIncome - totalExpense;

      // 1.1. Bugünkü Özet Hesaplamaları
      const todayStr = new Date().toISOString().split('T')[0];
      let todayIncome = 0;
      let todayExpense = 0;
      let todayCount = 0;

      transactions.forEach(tx => {
        const txDateStr = tx.date ? tx.date.split('T')[0] : '';
        if (txDateStr === todayStr) {
          todayCount++;
          if (tx.type === 'income') {
            todayIncome += tx.amount;
          } else if (tx.type === 'expense') {
            todayExpense += tx.amount;
          }
        }
      });

      const todayNet = todayIncome - todayExpense;

      // Bugünkü Akış Kartını Güncelle
      if (todayNetFlow) {
        animateValue(todayNetFlow, parseCardValue(todayNetFlow), todayNet, 800, (val) => {
          const prefix = val > 0 ? '+' : '';
          return prefix + formatCurrency(val);
        });
        
        if (todayNet > 0) {
          todayNetFlow.className = 'metric-value positive';
        } else if (todayNet < 0) {
          todayNetFlow.className = 'metric-value negative';
        } else {
          todayNetFlow.className = 'metric-value neutral';
        }
      }

      // Bugünkü İşlem Sayısını Güncelle
      if (todayTxCount) {
        animateValue(todayTxCount, parseCardValue(todayTxCount), todayCount, 800, (val) => `${Math.floor(val)} İşlem`);
      }

      // Finansal Durumu Güncelle
      if (todayHealthStatus) {
        if (todayCount === 0) {
          todayHealthStatus.className = 'metric-value neutral';
          todayHealthStatus.innerHTML = '<i class="fa-solid fa-face-meh text-muted"></i> İşlem Yok';
        } else if (todayNet >= 0) {
          todayHealthStatus.className = 'metric-value positive';
          todayHealthStatus.innerHTML = '<i class="fa-solid fa-heart-pulse text-success"></i> Dengeli';
        } else {
          todayHealthStatus.className = 'metric-value negative';
          todayHealthStatus.innerHTML = '<i class="fa-solid fa-circle-exclamation text-danger"></i> Gider Fazla';
        }
      }

      // 2. Kart Verilerini Güncelle (Animasyonlu)
      animateValue(totalIncomeValue, parseCardValue(totalIncomeValue), totalIncome, 800, formatCurrency);
      animateValue(totalExpenseValue, parseCardValue(totalExpenseValue), totalExpense, 800, formatCurrency);
      animateValue(netBalanceValue, parseCardValue(netBalanceValue), netBalance, 800, formatCurrency);
      // Bütçe panelinde sadeleştirilmiş işlem listesi (Yatırımlar hariç)
      const budgetTransactions = transactions.filter(tx => !tx.isInvestment);
      txCounterText.textContent = `${budgetTransactions.length} İşlem`;

      // 3. Net Bakiye Rengini ve Trend Göstergesini Güncelle
      if (netBalance > 0) {
        netBalanceValue.style.color = '#10b981'; // Yeşil
        netBalanceStatus.innerHTML = '<i class="fa-solid fa-arrow-trend-up text-success"></i> Bakiyeniz artıda';
        netBalanceStatus.className = 'fin-card-footer text-success';
      } else if (netBalance < 0) {
        netBalanceValue.style.color = '#f43f5e'; // Rose kırmızı
        netBalanceStatus.innerHTML = '<i class="fa-solid fa-arrow-trend-down text-danger"></i> Bakiyeniz ekside';
        netBalanceStatus.className = 'fin-card-footer text-success'; // CSS rengi ezilmesin
        netBalanceStatus.querySelector('i').style.color = '#f43f5e';
      } else {
        netBalanceValue.style.color = '#f9fafb'; // Beyaz
        netBalanceStatus.innerHTML = '<i class="fa-solid fa-arrow-right-left text-muted"></i> Bakiye nötr';
        netBalanceStatus.className = 'fin-card-footer text-muted';
      }

      // 4. İşlem Geçmişi Listesini Çiz
      if (budgetTransactions.length === 0) {
        txListContainer.innerHTML = `
          <div class="empty-state-notice">
            <i class="fa-solid fa-receipt empty-icon"></i>
            <p>Kayıtlı işlem bulunamadı. İlk işleminizi soldaki formdan ekleyebilirsiniz!</p>
          </div>
        `;
        
        // Eski kullanıcının grafiklerinin ve önerilerinin kalmasını önlemek için sıfırla
        if (typeof categoryChartInstance !== 'undefined' && categoryChartInstance) {
          categoryChartInstance.destroy();
          categoryChartInstance = null;
        }
        if (typeof compareChartInstance !== 'undefined' && compareChartInstance) {
          compareChartInstance.destroy();
          compareChartInstance = null;
        }
        if (typeof analysisCategoryChart !== 'undefined' && analysisCategoryChart) {
          analysisCategoryChart.destroy();
          analysisCategoryChart = null;
        }
        if (typeof analysisCompareChart !== 'undefined' && analysisCompareChart) {
          analysisCompareChart.destroy();
          analysisCompareChart = null;
        }
        
        // Önerileri sıfırla
        const suggestionsListContainer = document.getElementById('dashboard-suggestions-list');
        if (suggestionsListContainer) {
          suggestionsListContainer.innerHTML = `
            <div class="empty-state-notice">
              <i class="fa-solid fa-lightbulb empty-icon"></i>
              <p>Öneri ve analiz üretilebilmesi için öncelikle harcama veya gelir eklemeniz gerekmektedir.</p>
            </div>
          `;
        }
        
        // Sağlık skorunu sıfırla
        const healthScoreText = document.getElementById('health-score-text');
        const healthScoreRing = document.getElementById('health-score-ring');
        const healthScoreLabel = document.getElementById('health-score-label');
        if (healthScoreText && healthScoreRing && healthScoreLabel) {
          healthScoreText.textContent = '0';
          healthScoreRing.style.strokeDashoffset = '364.4';
          healthScoreRing.style.stroke = 'var(--text-muted)';
          healthScoreLabel.textContent = 'Veri Yok';
          healthScoreLabel.style.color = 'var(--text-muted)';
        }
        
        return;
      }

      let listHTML = '';
      budgetTransactions.forEach(tx => {
        const icon = getCategoryIcon(tx.category);
        
        // Tarih formatlama
        const dateObj = new Date(tx.date);
        const formattedDate = dateObj.toLocaleDateString('tr-TR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        });

        // Yatırım etiketini oluştur
        let badgeHTML = '';
        if (tx.isInvestment) {
          let badgeText = 'Yatırım';
          let badgeClass = 'badge-yatirim';
          if (tx.investmentType === 'Hisse Senedi') {
            badgeText = 'Hisse';
            badgeClass = 'badge-hisse';
          } else if (tx.investmentType === 'Altın') {
            badgeText = 'Altın';
            badgeClass = 'badge-altin';
          } else if (tx.investmentType === 'Dolar' || tx.investmentType === 'Euro') {
            badgeText = 'Döviz';
            badgeClass = 'badge-doviz';
          }
          badgeHTML = `<span class="tx-badge ${badgeClass}">${badgeText}</span>`;
        }

        // Yatırım işlemi için özel miktar / tutar kontrolü
        let amountHTML = '';
        if (tx.isInvestment) {
          amountHTML = `
            <span class="tx-amount-text expense" title="Toplam Yatırım Tutarı">
              -₺${tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
            </span>
          `;
        } else {
          // Normal gelir/gider işlemleri
          amountHTML = `
            <span class="tx-amount-text ${tx.type}">
              ${tx.type === 'income' ? '+' : '-'}₺${tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
            </span>
          `;
        }

        listHTML += `
          <div class="tx-item">
            <div class="tx-item-left">
              <div class="tx-cat-icon-box cat-${tx.category}">
                <i class="fa-solid ${icon}"></i>
              </div>
              <div class="tx-details">
                <span class="tx-title">${tx.category}${badgeHTML}</span>
                ${tx.description ? `<span class="tx-desc">${tx.description}</span>` : ''}
                <span class="tx-date-sub">${formattedDate}</span>
              </div>
            </div>
            <div class="tx-item-right">
              ${amountHTML}
              <button class="btn-delete-tx" data-id="${tx._id}" title="Kaydı Sil">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>
        `;
      });

      txListContainer.innerHTML = listHTML;

      // 5. Silme Butonlarına Olay Dinleyicileri Ekle
      const deleteButtons = txListContainer.querySelectorAll('.btn-delete-tx');
      deleteButtons.forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const transactionId = btn.getAttribute('data-id');
          await deleteTransactionRecord(transactionId);
        });
      });

      // 6. Bütçe Analizi, Grafikleri ve Akıllı Önerileri güncelle
      await fetchAndRenderAnalysis();
      await fetchAndRenderSuggestions();

    } catch (error) {
      console.error('[FinTrack - Fetch Transactions] Hatası:', error);
      showToast('İşlemler güncellenirken bir bağlantı hatası oluştu.', 'error');
    }
  }

  /**
   * Gelir/Gider Kaydını Sil (API)
   * @param {string} id - İşlem ID'si
   */
  async function deleteTransactionRecord(id) {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${BASE_URL}/transactions/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        showToast('Kayıt başarıyla silindi.', 'success');
        // Listeyi, bakiyeleri ve analiz ekranını anında güncelle
        await fetchAndRenderTransactions();
        await fetchAndRenderAnalysisData();
      } else {
        showToast(data.message || 'Silme işlemi gerçekleştirilemedi.', 'error');
      }
    } catch (error) {
      console.error('[FinTrack - Delete Transaction] Hatası:', error);
      showToast('Bağlantı hatası! Silme işlemi başarısız.', 'error');
    }
  }

  /**
   * Bütçe Analiz Verilerini Çek, Grafik ve Önerileri Çiz
   */
  async function fetchAndRenderAnalysis() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${BASE_URL}/transactions/analysis`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Analiz verileri alınamadı.');

      const data = await response.json();

      const { totalIncome, totalExpense, netBalance, savingsRate, categoryTotals, suggestions } = data;

      // 1. Tasarruf Oranı Kartını Güncelle
      animateValue(savingsRateValue, parseCardValue(savingsRateValue), savingsRate, 800, (val) => `${Math.round(val)}%`);
      
      const savingsRateCard = document.getElementById('savings-rate-card');
      if (savingsRate >= 20) {
        savingsRateValue.style.color = '#10b981'; // Yeşil
        savingsRateStatus.innerHTML = '<i class="fa-solid fa-circle-check text-success"></i> Mükemmel birikim seviyesi';
        if (savingsRateCard) savingsRateCard.style.borderColor = 'rgba(16, 185, 129, 0.25)';
      } else if (savingsRate >= 10) {
        savingsRateValue.style.color = '#06b6d4'; // Cyan
        savingsRateStatus.innerHTML = '<i class="fa-solid fa-circle-info text-primary"></i> Kararlı tasarruf düzeyi';
        if (savingsRateCard) savingsRateCard.style.borderColor = 'rgba(6, 182, 212, 0.25)';
      } else if (savingsRate >= 0) {
        savingsRateValue.style.color = '#f59e0b'; // Amber
        savingsRateStatus.innerHTML = '<i class="fa-solid fa-circle-exclamation text-warning"></i> Tasarruf hedefini artırın';
        if (savingsRateCard) savingsRateCard.style.borderColor = 'rgba(245, 158, 11, 0.25)';
      } else {
        savingsRateValue.style.color = '#f43f5e'; // Kırmızı (Ekside)
        savingsRateStatus.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-danger"></i> Birikim yapılamıyor';
        if (savingsRateCard) savingsRateCard.style.borderColor = 'rgba(244, 63, 94, 0.25)';
      }

      // 2. Öneriler Listesini Güncelle
      if (!suggestions || suggestions.length === 0) {
        suggestionsListContainer.innerHTML = `
          <div class="empty-state-notice">
            <i class="fa-solid fa-circle-question empty-icon"></i>
            <p>Öneri ve analiz üretilebilmesi için öncelikle işlem geçmişinizi oluşturmanız gerekmektedir.</p>
          </div>
        `;
      } else {
        let suggestionsHTML = '';
        suggestions.forEach(sug => {
          suggestionsHTML += `
            <div class="suggestion-card ${sug.type}">
              <div class="suggestion-card-icon">
                <i class="fa-solid ${sug.icon}"></i>
              </div>
              <div class="suggestion-card-content">
                ${sug.message}
              </div>
            </div>
          `;
        });
        suggestionsListContainer.innerHTML = suggestionsHTML;
      }

      // 3. Grafikleri Güncelle
      renderCategoryExpensesChart(categoryTotals);
      renderIncomeVsExpenseChart(totalIncome, totalExpense);

    } catch (error) {
      console.error('[FinTrack - Fetch Analysis] Hatası:', error);
    }
  }

  /**
   * Kategori Giderleri Doughnut Grafiği (Chart.js)
   */
  function renderCategoryExpensesChart(categoryTotals) {
    const ctx = document.getElementById('category-chart');
    if (!ctx) return;

    const categories = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);

    // Eğer harcama yoksa veya hepsi sıfırsa grafiği boş gösterme kontrolü
    const totalSpent = values.reduce((a, b) => a + b, 0);
    
    // Chart.js konfigürasyon renkleri (Neon ve parlayan)
    const backgroundColors = [
      '#f59e0b', // Market (Amber)
      '#818cf8', // Fatura (Indigo)
      '#10b981', // Maaş (Emerald)
      '#06b6d4', // Eğitim (Cyan)
      '#ec4899', // Eğlence (Pink)
      '#38bdf8', // Ulaşım (Sky)
      '#a78bfa', // Yatırım (Purple)
      '#6b7280'  // Diğer (Gray)
    ];

    if (categoryChartInstance) {
      categoryChartInstance.destroy();
    }

    if (totalSpent === 0) {
      categoryChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Harcama Yok'],
          datasets: [{
            data: [1],
            backgroundColor: ['rgba(255, 255, 255, 0.05)'],
            borderColor: ['rgba(255, 255, 255, 0.1)'],
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { enabled: false }
          }
        }
      });
      return;
    }

    categoryChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: categories,
        datasets: [{
          data: values,
          backgroundColor: backgroundColors,
          borderColor: '#0f162a',
          borderWidth: 2,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: '#9ca3af',
              font: {
                family: 'Plus Jakarta Sans',
                size: 11,
                weight: '500'
              },
              padding: 14,
              boxWidth: 12,
              boxHeight: 12,
              usePointStyle: true
            }
          },
          tooltip: {
            backgroundColor: 'rgba(15, 22, 42, 0.85)',
            titleColor: '#f9fafb',
            bodyColor: '#f9fafb',
            borderColor: 'rgba(255, 255, 255, 0.08)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function(context) {
                const val = context.raw;
                const percentage = Math.round((val / totalSpent) * 100);
                return ` ${context.label}: ₺${val.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} (%${percentage})`;
              }
            }
          }
        }
      }
    });
  }

  /**
   * Gelir / Gider Karşılaştırmalı Bar Grafiği (Chart.js)
   */
  function renderIncomeVsExpenseChart(totalIncome, totalExpense) {
    const ctx = document.getElementById('compare-chart');
    if (!ctx) return;

    if (compareChartInstance) {
      compareChartInstance.destroy();
    }

    compareChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Toplam Gelir', 'Toplam Gider'],
        datasets: [{
          label: 'Bütçe',
          data: [totalIncome, totalExpense],
          backgroundColor: [
            'rgba(16, 185, 129, 0.65)', // Yeşil
            'rgba(244, 63, 94, 0.65)'   // Kırmızı
          ],
          borderColor: [
            '#10b981',
            '#f43f5e'
          ],
          borderWidth: 1.5,
          borderRadius: 6,
          barThickness: 35
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15, 22, 42, 0.85)',
            titleColor: '#f9fafb',
            bodyColor: '#f9fafb',
            borderColor: 'rgba(255, 255, 255, 0.08)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function(context) {
                return ` Miktar: ₺${context.raw.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#9ca3af',
              font: {
                family: 'Plus Jakarta Sans',
                weight: '600'
              }
            }
          },
          y: {
            grid: {
              color: 'rgba(255, 255, 255, 0.05)',
              drawTicks: false
            },
            ticks: {
              color: '#9ca3af',
              font: {
                family: 'Plus Jakarta Sans'
              },
              callback: function(value) {
                return '₺' + value.toLocaleString('tr-TR');
              }
            }
          }
        }
      }
    });
  }

  // ==========================================
  // 5. EVENT LISTENERS (ETKİLEŞİMLER)
  // ==========================================

  // Ekran geçiş linkleri
  linkToRegister.addEventListener('click', (e) => {
    e.preventDefault();
    switchScreen('register');
  });

  linkToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    switchScreen('login');
  });

  // Giriş Yap Formu Submit
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const btnSubmit = document.getElementById('btn-login-submit');
    const originalText = btnSubmit.innerHTML;
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Giriş Yapılıyor...';

    try {
      const response = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Token'ı kaydet ve yönlendir
        localStorage.setItem('token', data.token);
        showToast(`Hoş geldin, ${data.user.name}! Başarıyla giriş yapıldı.`, 'success');
        
        // Formu temizle
        loginForm.reset();

        // Oturumu denetleyip yönlendir
        await checkActiveSession();
      } else {
        // Hata mesajını göster
        showToast(data.message || 'Giriş yapılamadı, lütfen bilgilerinizi kontrol edin.', 'error');
      }
    } catch (error) {
      console.error('[FinTrack - Login Error]', error);
      showToast('Bağlantı hatası! Lütfen sunucunun aktif olduğundan emin olun.', 'error');
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = originalText;
    }
  });

  // Kayıt Ol Formu Submit
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;

    const btnSubmit = document.getElementById('btn-register-submit');
    const originalText = btnSubmit.innerHTML;
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Kaydediliyor...';

    try {
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Token'ı kaydet ve yönlendir
        localStorage.setItem('token', data.token);
        showToast('Tebrikler! Hesabınız başarıyla oluşturuldu.', 'success');
        
        // Formu temizle
        registerForm.reset();

        // Oturumu denetleyip yönlendir
        await checkActiveSession();
      } else {
        // Sunucu hata mesajını göster
        showToast(data.message || 'Kayıt oluşturulamadı, girdi hatası.', 'error');
      }
    } catch (error) {
      console.error('[FinTrack - Register Error]', error);
      showToast('Bağlantı hatası! Lütfen sunucunun aktif olduğundan emin olun.', 'error');
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = originalText;
    }
  });

  // Çıkış Yap Butonu
  btnLogout.addEventListener('click', () => {
    localStorage.removeItem('token');
    showToast('Oturum kapatıldı. Güvenli çıkış yapıldı.', 'info');
    
    // Sekmeleri varsayılana sıfırla
    if (tabBudget && tabInvestment && tabAnalysis && tabSettings) {
      tabBudget.classList.add('active');
      tabInvestment.classList.remove('active');
      tabAnalysis.classList.remove('active');
      tabSettings.classList.remove('active');
      budgetView.classList.remove('hidden');
      investmentView.classList.add('hidden');
      analysisView.classList.add('hidden');
      settingsView.classList.add('hidden');
    }
    
    if (headerDateTime) headerDateTime.classList.add('hidden');
    checkActiveSession();
  });

  // Sekmeler Arası Geçiş Etkileşimi
  if (tabBudget && tabInvestment && tabAnalysis && tabSettings && tabGoals) {
    tabBudget.addEventListener('click', () => {
      tabBudget.classList.add('active');
      tabInvestment.classList.remove('active');
      tabAnalysis.classList.remove('active');
      tabSettings.classList.remove('active');
      tabGoals.classList.remove('active');
      budgetView.classList.remove('hidden');
      investmentView.classList.add('hidden');
      analysisView.classList.add('hidden');
      settingsView.classList.add('hidden');
      goalsView.classList.add('hidden');
      
      // Akıllı önerileri ve skor tablosunu da güncelle
      fetchAndRenderSuggestions();
    });

    tabInvestment.addEventListener('click', () => {
      tabInvestment.classList.add('active');
      tabBudget.classList.remove('active');
      tabAnalysis.classList.remove('active');
      tabSettings.classList.remove('active');
      tabGoals.classList.remove('active');
      investmentView.classList.remove('hidden');
      budgetView.classList.add('hidden');
      analysisView.classList.add('hidden');
      settingsView.classList.add('hidden');
      goalsView.classList.add('hidden');
      
      // Yatırımları ve piyasa kurlarını yükle
      fetchAndRenderInvestments();
      fetchMarketRates();
    });

    tabAnalysis.addEventListener('click', () => {
      tabAnalysis.classList.add('active');
      tabBudget.classList.remove('active');
      tabInvestment.classList.remove('active');
      tabSettings.classList.remove('active');
      tabGoals.classList.remove('active');
      analysisView.classList.remove('hidden');
      budgetView.classList.add('hidden');
      investmentView.classList.add('hidden');
      settingsView.classList.add('hidden');
      goalsView.classList.add('hidden');
      
      // Gelişmiş Analiz Verilerini ve Filtrelenmiş Tabloyu Getir
      fetchAndRenderAnalysisData();
    });
    
    tabGoals.addEventListener('click', () => {
      tabGoals.classList.add('active');
      tabBudget.classList.remove('active');
      tabInvestment.classList.remove('active');
      tabAnalysis.classList.remove('active');
      tabSettings.classList.remove('active');
      goalsView.classList.remove('hidden');
      budgetView.classList.add('hidden');
      investmentView.classList.add('hidden');
      analysisView.classList.add('hidden');
      settingsView.classList.add('hidden');
      
      // Hedefleri ve rozetleri yükle
      fetchAndRenderGoals();
    });

    tabSettings.addEventListener('click', () => {
      tabSettings.classList.add('active');
      tabBudget.classList.remove('active');
      tabInvestment.classList.remove('active');
      tabAnalysis.classList.remove('active');
      tabGoals.classList.remove('active');
      settingsView.classList.remove('hidden');
      budgetView.classList.add('hidden');
      investmentView.classList.add('hidden');
      analysisView.classList.add('hidden');
      goalsView.classList.add('hidden');
      
      // Ayarlar alanlarını kullanıcının cari bilgileriyle doldur
      fillSettingsFields();
    });
  }

  // Kategori Yatırım İkon Seçici
  function getInvestmentIcon(type) {
    const icons = {
      'Altın': 'fa-coins',
      'Dolar': 'fa-dollar-sign',
      'Euro': 'fa-euro-sign',
      'Hisse Senedi': 'fa-chart-line',
      'Kripto': 'fa-chart-pie' // Legacy/Eski Kripto verisi desteği
    };
    return icons[type] || 'fa-chart-pie'; // Bilinmeyen/eski yatırımlar için güvenli fallback ikonu
  }

  /**
   * Yatırımları API'den Çek ve Render Et
   */
  async function fetchAndRenderInvestments() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${BASE_URL}/investments`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Yatırımlar yüklenemedi.');

      const data = await response.json();
      const investments = data.investments || [];
      const stats = data.stats || { totalValue: 0, totalCost: 0, totalProfitLoss: 0, totalProfitLossPercentage: 0 };

      // 1. Özet Kartlarını Güncelle
      animateValue(invTotalValue, parseCardValue(invTotalValue), stats.totalValue, 800, formatCurrency);
      animateValue(invTotalCost, parseCardValue(invTotalCost), stats.totalCost, 800, formatCurrency);
      
      const formatProfit = (val) => (val >= 0 ? '+' : '') + formatCurrency(val);
      animateValue(invTotalProfit, parseCardValue(invTotalProfit), stats.totalProfitLoss, 800, formatProfit);
      invCounterText.textContent = `${investments.length} Varlık`;

      // 2. Kar/Zarar Durum Kartı Renklerini Güncelle
      if (stats.totalProfitLoss > 0) {
        invTotalProfit.style.color = '#10b981'; // Yeşil
        invTotalProfitPercentage.innerHTML = `<i class="fa-solid fa-arrow-trend-up text-success"></i> +${stats.totalProfitLossPercentage.toFixed(2)}% Kar`;
        invTotalProfitPercentage.className = 'fin-card-footer text-success';
        invTotalProfitCard.className = 'fin-card profit-loss positive glass';
        invTotalProfitIcon.style.background = 'rgba(16, 185, 129, 0.1)';
        invTotalProfitIcon.style.color = '#10b981';
        invTotalProfitIcon.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i>';
      } else if (stats.totalProfitLoss < 0) {
        invTotalProfit.style.color = '#f43f5e'; // Rose Kırmızı
        invTotalProfitPercentage.innerHTML = `<i class="fa-solid fa-arrow-trend-down text-danger"></i> ${stats.totalProfitLossPercentage.toFixed(2)}% Zarar`;
        invTotalProfitPercentage.className = 'fin-card-footer text-danger';
        invTotalProfitCard.className = 'fin-card profit-loss negative glass';
        invTotalProfitIcon.style.background = 'rgba(244, 63, 94, 0.1)';
        invTotalProfitIcon.style.color = '#f43f5e';
        invTotalProfitIcon.innerHTML = '<i class="fa-solid fa-arrow-trend-down"></i>';
      } else {
        invTotalProfit.style.color = '#f9fafb';
        invTotalProfitPercentage.innerHTML = '<i class="fa-solid fa-scale-balanced text-muted"></i> 0.00% Nötr';
        invTotalProfitPercentage.className = 'fin-card-footer text-muted';
        invTotalProfitCard.className = 'fin-card profit-loss glass';
        invTotalProfitIcon.style.background = 'rgba(255, 255, 255, 0.05)';
        invTotalProfitIcon.style.color = 'var(--text-muted)';
        invTotalProfitIcon.innerHTML = '<i class="fa-solid fa-scale-balanced"></i>';
      }

      // 3. Yatırım Kartı Listesini Çiz
      if (investments.length === 0) {
        invListContainer.innerHTML = `
          <div class="empty-state-notice">
            <i class="fa-solid fa-chart-line empty-icon"></i>
            <p>Henüz yatırım eklenmedi</p>
          </div>
        `;
        return;
      }

      let cardsHTML = '';
      investments.forEach(inv => {
        const icon = getInvestmentIcon(inv.type);
        
        // Güvenli sayı dönüşümleri ve varsayılan yedekler (Legacy veriler için koruma)
        const amount = Number(inv.amount) || 0;
        const purchasePrice = Number(inv.purchasePrice) || 0;
        const currentPrice = Number(inv.currentPrice) || 0;
        const totalCost = Number(inv.totalCost) || 0;
        const currentValue = Number(inv.currentValue) || 0;
        const profitLoss = Number(inv.profitLoss) || 0;
        const profitLossPercentage = Number(inv.profitLossPercentage) || 0;

        const profitLossStr = (profitLoss >= 0 ? '+' : '') + formatCurrency(profitLoss);
        const percentageStr = (profitLoss >= 0 ? '+' : '') + profitLossPercentage.toFixed(2) + '%';
        
        let profitClass = 'profit-zero';
        let profitIcon = 'fa-scale-balanced';
        if (profitLoss > 0) {
          profitClass = 'profit-positive';
          profitIcon = 'fa-arrow-trend-up';
        } else if (profitLoss < 0) {
          profitClass = 'profit-negative';
          profitIcon = 'fa-arrow-trend-down';
        }

        // Tarih formatı
        const formattedDate = new Date(inv.date).toLocaleDateString('tr-TR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        });

        if (inv.type === 'Hisse Senedi') {
          cardsHTML += `
            <div class="investment-card stock-card">
              <div class="inv-card-header">
                <div class="inv-title-box">
                  <div class="inv-icon-box inv-Hisse">
                    <i class="fa-solid ${icon}"></i>
                  </div>
                  <div class="inv-details">
                    <span class="inv-name" style="letter-spacing: 0.5px; font-weight: 700;">${inv.name}</span>
                    <span class="inv-type-badge stock-badge">${inv.type}</span>
                  </div>
                </div>
                <div class="inv-action-box">
                  <span class="tx-date-sub">${formattedDate}</span>
                  <button class="btn-delete-tx btn-delete-inv" data-id="${inv._id}" title="Yatırımı Sil">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
              <div class="inv-body">
                <div class="inv-val-row">
                  <span>Hisse Kodu:</span>
                  <strong style="color: var(--color-primary); font-weight: 700; letter-spacing: 0.5px;">${inv.name}</strong>
                </div>
                <div class="inv-val-row">
                  <span>Adet:</span>
                  <strong style="color: var(--text-light); font-weight: 600;">${amount.toLocaleString('tr-TR')} Adet</strong>
                </div>
                <div class="inv-val-row">
                  <span>Toplam Alış Fiyatı:</span>
                  <span>₺${purchasePrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div class="inv-val-row">
                  <span>Birim Fiyat (Güncel):</span>
                  <span>₺${currentPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div class="inv-val-row" style="border-top: 1px solid rgba(255,255,255,0.03); padding-top: 8px; margin-top: 4px;">
                  <span>Toplam Yatırım:</span>
                  <strong style="color: var(--text-light); font-weight: 600;">₺${totalCost.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</strong>
                </div>
                <div class="inv-val-row">
                  <span>Güncel Değer:</span>
                  <span class="inv-val-highlight">₺${currentValue.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div class="inv-val-row">
                  <span>Kar / Zarar:</span>
                  <span class="inv-profit-badge ${profitClass}">
                    <i class="fa-solid ${profitIcon}"></i> ${profitLossStr} (${percentageStr})
                  </span>
                </div>
              </div>
            </div>
          `;
        } else {
          cardsHTML += `
            <div class="investment-card">
              <div class="inv-card-header">
                <div class="inv-title-box">
                  <div class="inv-icon-box inv-${inv.type === 'Hisse Senedi' ? 'Hisse' : inv.type}">
                    <i class="fa-solid ${icon}"></i>
                  </div>
                  <div class="inv-details">
                    <span class="inv-name">${inv.name}</span>
                    <span class="inv-type-badge">${inv.type}</span>
                  </div>
                </div>
                <div class="inv-action-box">
                  <span class="tx-date-sub">${formattedDate}</span>
                  <button class="btn-delete-tx btn-delete-inv" data-id="${inv._id}" title="Yatırımı Sil">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
              <div class="inv-body">
                <div class="inv-val-row">
                  <span>Miktar:</span>
                  <strong style="color: var(--text-light);">${inv.amount.toLocaleString('tr-TR', { maximumFractionDigits: 6 })}${inv.type === 'Altın' ? ' ' + (inv.unit || 'gr') : ''}</strong>
                </div>
                <div class="inv-val-row">
                  <span>Toplam Alış / Birim Güncel:</span>
                  <span>₺${inv.purchasePrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} / ₺${inv.currentPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div class="inv-val-row" style="border-top: 1px solid rgba(255,255,255,0.03); padding-top: 8px; margin-top: 4px;">
                  <span>Güncel Değer:</span>
                  <span class="inv-val-highlight">₺${inv.currentValue.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div class="inv-val-row">
                  <span>Kar / Zarar:</span>
                  <span class="inv-profit-badge ${profitClass}">
                    <i class="fa-solid ${profitIcon}"></i> ${profitLossStr} (${percentageStr})
                  </span>
                </div>
              </div>
            </div>
          `;
        }
      });

      invListContainer.innerHTML = cardsHTML;

      // 4. Silme Butonlarına Olay Dinleyicileri Ekle
      const deleteButtons = invListContainer.querySelectorAll('.btn-delete-inv');
      deleteButtons.forEach(btn => {
        btn.addEventListener('click', async () => {
          const invId = btn.getAttribute('data-id');
          await deleteInvestmentRecord(invId);
        });
      });

      // Akıllı önerileri ve bütçe skorunu da güncelle
      fetchAndRenderSuggestions();

    } catch (error) {
      console.error('[FinTrack - Fetch Investments] Hatası:', error);
      showToast('Yatırımlar güncellenirken bir bağlantı hatası oluştu.', 'error');
    }
  }

  /**
   * Yatırım Kaydını Sil (API)
   */
  async function deleteInvestmentRecord(id) {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${BASE_URL}/investments/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        showToast('Yatırım kaydı başarıyla silindi.', 'success');
        await fetchAndRenderInvestments();
      } else {
        showToast(data.message || 'Silme işlemi gerçekleştirilemedi.', 'error');
      }
    } catch (error) {
      console.error('[FinTrack - Delete Investment] Hatası:', error);
      showToast('Bağlantı hatası! Silme işlemi başarısız.', 'error');
    }
  }

  // --- CANLI ALTIN VE DÖVİZ KURLARI (MARKET RATES) API ENTEGRASYONU ---
  let isFetchingMarket = false;

  async function fetchMarketRates() {
    const marketGoldPrice = document.getElementById('market-gold-price');
    const marketGoldChange = document.getElementById('market-gold-change');
    const marketUsdPrice = document.getElementById('market-usd-price');
    const marketUsdChange = document.getElementById('market-usd-change');
    const marketEurPrice = document.getElementById('market-eur-price');
    const marketEurChange = document.getElementById('market-eur-change');
    const marketStatus = document.getElementById('market-status-badge');

    if (!marketGoldPrice) return;

    if (isFetchingMarket) return;
    isFetchingMarket = true;

    // Sade yüklenme durumu
    if (marketStatus) {
      marketStatus.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Kurlar Alınıyor...';
      marketStatus.style.color = 'var(--text-muted)';
    }

    const token = localStorage.getItem('token');

    const updateUI = (rates, isLive) => {
      // Gram Altın
      const goldVal = rates.GOLD.price;
      const goldChg = rates.GOLD.change;
      if (marketGoldPrice) {
        marketGoldPrice.textContent = '₺' + goldVal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }
      if (marketGoldChange) {
        const sign = goldChg > 0 ? '+' : '';
        const chgClass = goldChg > 0 ? 'positive' : (goldChg < 0 ? 'negative' : 'neutral');
        const icon = goldChg > 0 ? 'fa-arrow-trend-up' : (goldChg < 0 ? 'fa-arrow-trend-down' : 'fa-minus');
        marketGoldChange.innerHTML = `<i class="fa-solid ${icon}"></i> ${sign}${goldChg.toFixed(2)}%`;
        marketGoldChange.className = `market-change ${chgClass}`;
      }

      // Dolar
      const usdVal = rates.USD.price;
      const usdChg = rates.USD.change;
      if (marketUsdPrice) {
        marketUsdPrice.textContent = '₺' + usdVal.toLocaleString('tr-TR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
      }
      if (marketUsdChange) {
        const sign = usdChg > 0 ? '+' : '';
        const chgClass = usdChg > 0 ? 'positive' : (usdChg < 0 ? 'negative' : 'neutral');
        const icon = usdChg > 0 ? 'fa-arrow-trend-up' : (usdChg < 0 ? 'fa-arrow-trend-down' : 'fa-minus');
        marketUsdChange.innerHTML = `<i class="fa-solid ${icon}"></i> ${sign}${usdChg.toFixed(2)}%`;
        marketUsdChange.className = `market-change ${chgClass}`;
      }

      // Euro
      const eurVal = rates.EUR.price;
      const eurChg = rates.EUR.change;
      if (marketEurPrice) {
        marketEurPrice.textContent = '₺' + eurVal.toLocaleString('tr-TR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
      }
      if (marketEurChange) {
        const sign = eurChg > 0 ? '+' : '';
        const chgClass = eurChg > 0 ? 'positive' : (eurChg < 0 ? 'negative' : 'neutral');
        const icon = eurChg > 0 ? 'fa-arrow-trend-up' : (eurChg < 0 ? 'fa-arrow-trend-down' : 'fa-minus');
        marketEurChange.innerHTML = `<i class="fa-solid ${icon}"></i> ${sign}${eurChg.toFixed(2)}%`;
        marketEurChange.className = `market-change ${chgClass}`;
      }

      if (marketStatus) {
        if (isLive) {
          marketStatus.innerHTML = '<i class="fa-solid fa-circle-check"></i> Canlı Fiyatlar';
          marketStatus.style.color = 'var(--color-secondary)';
          marketStatus.style.background = 'rgba(16, 185, 129, 0.08)';
          marketStatus.style.borderColor = 'rgba(16, 185, 129, 0.15)';
        } else {
          marketStatus.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> Gecikmeli/Varsayılan';
          marketStatus.style.color = 'var(--color-danger)';
          marketStatus.style.background = 'rgba(244, 63, 94, 0.08)';
          marketStatus.style.borderColor = 'rgba(244, 63, 94, 0.15)';
        }
      }
    };

    try {
      if (!token) throw new Error('Token bulunamadı.');

      const response = await fetch(`${BASE_URL}/stocks/market`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      if (data.status === 'success' && data.rates) {
        MARKET_RATES.GOLD = data.rates.GOLD.price;
        MARKET_RATES.USD = data.rates.USD.price;
        MARKET_RATES.EUR = data.rates.EUR.price;

        updateUI(data.rates, true);
        console.log('[Market Client] Kurlar canlı API ile güncellendi.');
        fetchAndRenderInvestments();
      } else {
        throw new Error('Geçersiz veri yapısı.');
      }
    } catch (error) {
      console.warn('[Market Client] API kurları alınamadı, yerel varsayılanlar kullanılacak:', error.message);
      
      const FALLBACK_MARKET_LOCAL = {
        GOLD: { price: 4352.00, change: 0.45 },
        USD: { price: 39.00, change: 0.05 },
        EUR: { price: 44.00, change: -0.12 }
      };

      MARKET_RATES.GOLD = FALLBACK_MARKET_LOCAL.GOLD.price;
      MARKET_RATES.USD = FALLBACK_MARKET_LOCAL.USD.price;
      MARKET_RATES.EUR = FALLBACK_MARKET_LOCAL.EUR.price;

      updateUI(FALLBACK_MARKET_LOCAL, false);
    } finally {
      isFetchingMarket = false;
      syncCurrentPriceWithRates();
    }
  }

  function syncCurrentPriceWithRates() {
    if (!invTypeSelect) return;
    const type = invTypeSelect.value;
    const invCurrentPriceInput = document.getElementById('inv-current-price');

    if (type === 'Altın') {
      if (invCurrentPriceInput) invCurrentPriceInput.value = MARKET_RATES.GOLD;
    } else if (type === 'Dolar') {
      if (invCurrentPriceInput) invCurrentPriceInput.value = MARKET_RATES.USD;
    } else if (type === 'Euro') {
      if (invCurrentPriceInput) invCurrentPriceInput.value = MARKET_RATES.EUR;
    }
    updateFormLabelsAndPlaceholders();
    updateInvestmentPreview();
  }


  // --- HİSSE SENEDİ ÖNERİ FİYATLARI API ENTEGRASYONU ---
  const FALLBACK_STOCKS_FRONTEND = [
    { code: 'ASELS', company: 'Aselsan', price: 142.00, change: 1.25, desc: 'Savunma Sanayii Teknolojileri', reason: 'Güçlü savunma siparişleri & ihracat potansiyeli' },
    { code: 'THYAO', company: 'Türk Hava Yolları', price: 318.00, change: -0.45, desc: 'Havacılık ve Ulaşım Sektörü', reason: 'Küresel genişleme & güçlü yolcu trafiği' },
    { code: 'GARAN', company: 'Garanti BBVA', price: 30.00, change: 0.85, desc: 'Bankacılık ve Finans Sektörü', reason: 'Güçlü özsermaye & kârlılık oranları' },
    { code: 'TUPRS', company: 'Tüpraş', price: 164.50, change: 2.10, desc: 'Petrol Rafinerisi ve Enerji', reason: 'Yüksek rafineri marjları & yeşil dönüşüm' },
    { code: 'AKBNK', company: 'Akbank', price: 52.50, change: -1.15, desc: 'Bankacılık ve Finans Sektörü', reason: 'Dijital liderlik & güçlü net kâr büyümesi' },
    { code: 'EREGL', company: 'Erdemir', price: 48.20, change: 0.00, desc: 'Demir ve Çelik Sanayii', reason: 'Çelik talebinde toparlanma & yüksek temettü geçmişi' },
    { code: 'BIMAS', company: 'BİM', price: 485.00, change: 1.55, desc: 'Organize Gıda Perakendeciliği', reason: 'Enflasyona karşı korumalı defansif yapı' },
    { code: 'KCHOL', company: 'Koç Holding', price: 210.00, change: 0.95, desc: 'Çok Sektörlü Holding', reason: 'Geniş iştirak portföyü & döviz cinsi gelirler' },
    { code: 'SASA', company: 'Sasa Polyester', price: 43.50, change: -2.30, desc: 'Kimya ve Polyester Üretimi', reason: 'Stratejik yatırımlar & yerli üretim avantajları' }
  ];

  let isFetchingStocks = false;

  async function fetchSuggestedStockPrices() {
    const suggestedGrid = document.querySelector('.suggested-stocks-grid');
    if (!suggestedGrid) return;

    if (isFetchingStocks) return;
    isFetchingStocks = true;

    // Loading State
    suggestedGrid.innerHTML = `
      <div class="stock-loading-state" style="grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 30px; color: var(--text-muted); font-size: 0.9rem; font-weight: 500;">
        <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.2rem; color: var(--color-primary);"></i>
        <span>Canlı hisse fiyatları sorgulanıyor...</span>
      </div>
    `;

    const token = localStorage.getItem('token');

    const renderCards = (stocks) => {
      let html = '';
      stocks.forEach(stock => {
        const changeVal = Number(stock.change) || 0;
        const changeClass = changeVal > 0 ? 'positive' : (changeVal < 0 ? 'negative' : 'neutral');
        const changeSign = changeVal > 0 ? '+' : '';
        const changeIcon = changeVal > 0 ? 'fa-arrow-trend-up' : (changeVal < 0 ? 'fa-arrow-trend-down' : 'fa-minus');
        const formattedPrice = '₺' + stock.price.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        html += `
          <div class="stock-suggest-card" data-code="${stock.code}" data-price="${stock.price}">
            <div class="stock-suggest-main">
              <span class="stock-suggest-code">${stock.code}</span>
              <div class="stock-suggest-price-box" style="display: flex; align-items: center; gap: 8px;">
                <span class="stock-suggest-price">${formattedPrice}</span>
                <span class="stock-change-badge ${changeClass}" style="font-size: 0.68rem; padding: 2px 6px; border-radius: 4px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
                  <i class="fa-solid ${changeIcon}"></i> ${changeSign}${changeVal.toFixed(2)}%
                </span>
              </div>
            </div>
            <div class="stock-suggest-company">${stock.company}</div>
            <div class="stock-suggest-desc">${stock.desc}</div>
            <div class="stock-suggest-reason">
              <i class="fa-solid fa-lightbulb text-warning" style="font-size: 0.75rem;"></i> ${stock.reason}
            </div>
          </div>
        `;
      });
      suggestedGrid.innerHTML = html;
    };

    try {
      if (!token) throw new Error('Token bulunamadı.');

      const response = await fetch(`${BASE_URL}/stocks/prices`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error(`HTTP hata: ${response.status}`);

      const data = await response.json();
      if (data.status === 'success' && Array.isArray(data.stocks)) {
        // STOCK_PRICES yerel nesnesini güncelle
        data.stocks.forEach(stock => {
          STOCK_PRICES[stock.code] = stock.price;
        });

        renderCards(data.stocks);
        console.log('[Stock Client] Hisseler canlı API/Cache ile yüklendi.');
        fetchAndRenderInvestments();
      } else {
        throw new Error('Geçersiz veri yapısı.');
      }

    } catch (error) {
      console.warn('[Stock Client] API fiyatları alınamadı, fallback fiyatlar kullanılıyor:', error.message);
      
      // STOCK_PRICES yerel nesnesini varsayılanlarla doldur
      FALLBACK_STOCKS_FRONTEND.forEach(stock => {
        STOCK_PRICES[stock.code] = stock.price;
      });

      renderCards(FALLBACK_STOCKS_FRONTEND);
    } finally {
      isFetchingStocks = false;
    }
  }


  // Yatırım Türüne Göre Birim Seçim Kutusunu Dinamik Gizleyip Göster ve Yatırım Adını Akıllıca Doldur
  const invTypeSelect = document.getElementById('inv-type');
  const invUnitRow = document.getElementById('inv-unit-row');
  const invNameInput = document.getElementById('inv-name');
  const suggestedStocksPanel = document.getElementById('suggested-stocks-panel');
  const invCurrentPriceInput = document.getElementById('inv-current-price');

  // Dinamik etiket ve önizleme güncelleme fonksiyonları (Scope-wide)
  const updateFormLabelsAndPlaceholders = () => {
    if (!invTypeSelect) return;
    const type = invTypeSelect.value;
    const invStockSelect = document.getElementById('inv-stock-select');
    const invCurrentPriceInput = document.getElementById('inv-current-price');
    
    if (type === 'Hisse Senedi') {
      if (invNameLabel) {
        invNameLabel.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i> Hisse Kodu';
      }
      
      // Hisse senedi seçimi dropdown'ını göster, normal metin girişini gizle
      if (invStockSelect) {
        invStockSelect.classList.remove('hidden');
        invStockSelect.required = true;
      }
      if (invNameInput) {
        // Eğer "Diğer/Manuel" seçiliyse ismi gizleme
        if (invStockSelect && invStockSelect.value === 'manual') {
          invNameInput.classList.remove('hidden');
          invNameInput.required = true;
          if (invNameLabel) {
            invNameLabel.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i> Hisse Kodu (Manuel)';
          }
          if (invCurrentPriceInput) {
            invCurrentPriceInput.removeAttribute('readonly');
            invCurrentPriceInput.style.opacity = '1';
            invCurrentPriceInput.style.cursor = 'text';
          }
        } else {
          invNameInput.classList.add('hidden');
          invNameInput.required = false;
          if (invCurrentPriceInput) {
            invCurrentPriceInput.setAttribute('readonly', 'true');
            invCurrentPriceInput.style.opacity = '0.85';
            invCurrentPriceInput.style.cursor = 'not-allowed';
          }
        }
        invNameInput.placeholder = 'Örn: THYAO, ASELS, AKBNK, BIMAS';
      }
      
      if (invAmountLabel) {
        invAmountLabel.innerHTML = '<i class="fa-solid fa-calculator"></i> Adet';
      }
      const invAmountInput = document.getElementById('inv-amount');
      if (invAmountInput) {
        invAmountInput.placeholder = 'Örn: 3';
        invAmountInput.step = 'any';
        invAmountInput.min = '0.000001';
      }
    } else {
      if (invNameLabel) {
        invNameLabel.innerHTML = '<i class="fa-solid fa-signature"></i> Yatırım Adı';
      }
      
      // Diğer türlerde dropdown'ı gizle, metin girişini göster
      if (invStockSelect) {
        invStockSelect.classList.add('hidden');
        invStockSelect.required = false;
      }
      if (invNameInput) {
        invNameInput.classList.remove('hidden');
        invNameInput.required = true;
        invNameInput.placeholder = 'Örn: Gram Altın, BTC, THYAO';
      }
      
      // Güncel Fiyatı daima readonly yap
      if (invCurrentPriceInput) {
        invCurrentPriceInput.setAttribute('readonly', 'true');
        invCurrentPriceInput.style.opacity = '0.85';
        invCurrentPriceInput.style.cursor = 'not-allowed';
      }
      
      if (invAmountLabel) {
        invAmountLabel.innerHTML = '<i class="fa-solid fa-coins"></i> Miktar';
      }
      const invAmountInput = document.getElementById('inv-amount');
      if (invAmountInput) {
        invAmountInput.placeholder = '0.00';
        invAmountInput.step = 'any';
        invAmountInput.min = '0.000001';
      }
    }
  };

  function updateInvestmentPreview() {
    if (!invPreviewBox || !invPreviewText || !invTypeSelect) return;
    
    const type = invTypeSelect.value;
    const amountVal = document.getElementById('inv-amount') ? document.getElementById('inv-amount').value : '';
    const currentVal = document.getElementById('inv-current-price') ? document.getElementById('inv-current-price').value : '';
    
    const amount = parseFloat(amountVal);
    const currentPrice = parseFloat(currentVal) || 0;
    
    if (isNaN(amount) || amount <= 0) {
      invPreviewBox.classList.add('hidden');
      return;
    }
    
    // Canlı piyasa referansına göre Tahmini Toplam Tutar
    let estimateMultiplier = 1;
    if (type === 'Altın') {
      const invUnit = document.getElementById('inv-unit');
      if (invUnit && invUnit.value === 'kg') {
        estimateMultiplier = 1000;
      }
    }
    
    // Referans fiyatı belirle (Inputtaki güncel fiyat yoksa yerel cache kurlarından oku)
    let refPrice = currentPrice;
    if (refPrice <= 0) {
      if (type === 'Altın') refPrice = MARKET_RATES.GOLD;
      else if (type === 'Dolar') refPrice = MARKET_RATES.USD;
      else if (type === 'Euro') refPrice = MARKET_RATES.EUR;
    }
    
    const estimatedTotal = amount * estimateMultiplier * refPrice;
    const formattedEstimate = estimatedTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    let unitText = '';
    if (type === 'Hisse Senedi') {
      unitText = ' Adet';
    } else if (type === 'Altın') {
      const invUnit = document.getElementById('inv-unit');
      unitText = ' ' + (invUnit ? invUnit.value : 'gr');
    } else if (type === 'Dolar') {
      unitText = ' USD';
    } else if (type === 'Euro') {
      unitText = ' EUR';
    }

    let previewHTML = `<div style="display: flex; flex-direction: column; gap: 6px; padding: 2px 0;">`;
    
    // Hesaplanan Tutar Satırı
    previewHTML += `<span><i class="fa-solid fa-wand-magic-sparkles text-primary-icon"></i> Toplam Hesaplanan Tutar: <strong>${amount.toLocaleString('tr-TR', { maximumFractionDigits: 6 })}${unitText}</strong> × ₺${refPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} = <strong>₺${formattedEstimate}</strong></span>`;
    
    previewHTML += `</div>`;

    invPreviewText.innerHTML = previewHTML;
    invPreviewBox.classList.remove('hidden');
  }

  if (invTypeSelect && invUnitRow) {
    // Dinamik hesaplama için canlı dinleyicileri bağla
    const invAmountInput = document.getElementById('inv-amount');
    const invPurchasePriceInput = document.getElementById('inv-purchase-price');
    const invCurrentPriceInput = document.getElementById('inv-current-price');
    if (invAmountInput) invAmountInput.addEventListener('input', updateInvestmentPreview);
    if (invPurchasePriceInput) invPurchasePriceInput.addEventListener('input', updateInvestmentPreview);
    if (invCurrentPriceInput) invCurrentPriceInput.addEventListener('input', updateInvestmentPreview);

    // Hisse senedi seçimi dropdown değiştiğinde tetiklenecek olay
    if (invStockSelect) {
      invStockSelect.addEventListener('change', () => {
        const value = invStockSelect.value;
        const invNameLabel = document.getElementById('inv-name-label');
        const invNameInput = document.getElementById('inv-name');
        const invCurrentPriceInput = document.getElementById('inv-current-price');
        
        if (value === 'manual') {
          // Diğer / Manuel Giriş seçildi
          if (invNameInput) {
            invNameInput.classList.remove('hidden');
            invNameInput.required = true;
            invNameInput.value = '';
            invNameInput.focus();
          }
          if (invNameLabel) {
            invNameLabel.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i> Hisse Kodu (Manuel)';
          }
          
          // Güncel fiyat alanını düzenlenebilir yap ve sıfırla
          if (invCurrentPriceInput) {
            invCurrentPriceInput.removeAttribute('readonly');
            invCurrentPriceInput.style.opacity = '1';
            invCurrentPriceInput.style.cursor = 'text';
            invCurrentPriceInput.value = '';
          }
          updateInvestmentPreview();
        } else if (value) {
          // Önerilen bir hisse seçildi
          if (invNameInput) {
            invNameInput.classList.add('hidden');
            invNameInput.required = false;
            invNameInput.value = value;
          }
          if (invNameLabel) {
            invNameLabel.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i> Hisse Kodu';
          }
          
          // Güncel fiyatı otomatik doldur ve alanı salt okunur yap
          const price = STOCK_PRICES[value] || 0;
          if (invCurrentPriceInput) {
            invCurrentPriceInput.value = price;
            invCurrentPriceInput.setAttribute('readonly', 'true');
            invCurrentPriceInput.style.opacity = '0.85';
            invCurrentPriceInput.style.cursor = 'not-allowed';
          }
          updateInvestmentPreview();
        }
      });
    }

    // Hisse kodu yazıldığında örnek fiyat bulucu canlı dinleyici
    if (invNameInput) {
      invNameInput.addEventListener('input', () => {
        const type = invTypeSelect.value;
        if (type === 'Hisse Senedi') {
          const code = invNameInput.value.trim().toUpperCase();
          // Eğer yazılan hisse kodu STOCK_PRICES yerel nesnemizde varsa kolaylık olsun diye güncel fiyatı doldur
          if (STOCK_PRICES[code]) {
            const price = STOCK_PRICES[code];
            if (invCurrentPriceInput && invStockSelect && invStockSelect.value === 'manual') {
              invCurrentPriceInput.value = price;
            }
          }
          updateInvestmentPreview();
        }
      });
    }

    // Sayfa ilk yüklendiğinde durum kontrolü ve varsayılan dolum
    if (invTypeSelect.value === 'Altın') {
      invUnitRow.classList.remove('hidden');
      if (invNameInput && !invNameInput.value) {
        invNameInput.value = 'Gram Altın';
      }
    } else {
      invUnitRow.classList.add('hidden');
    }

    if (suggestedStocksPanel) {
      if (invTypeSelect.value === 'Hisse Senedi') {
        suggestedStocksPanel.classList.remove('hidden');
        fetchSuggestedStockPrices();
      } else {
        suggestedStocksPanel.classList.add('hidden');
      }
    }

    // Sayfa açıldığında form etiketlerini ve önizlemeleri senkronize et
    updateFormLabelsAndPlaceholders();
    updateInvestmentPreview();

    // Altın birimi değiştiğinde hesaplama önizlemesini anında güncelle
    const invUnitSelect = document.getElementById('inv-unit');
    if (invUnitSelect) {
      invUnitSelect.addEventListener('change', updateInvestmentPreview);
    }

    invTypeSelect.addEventListener('change', () => {
      const type = invTypeSelect.value;
      
      // Birim alanını açıp kapat
      if (type === 'Altın') {
        invUnitRow.classList.remove('hidden');
      } else {
        invUnitRow.classList.add('hidden');
      }

      // Öneri panelini açıp kapat
      if (suggestedStocksPanel) {
        if (type === 'Hisse Senedi') {
          suggestedStocksPanel.classList.remove('hidden');
          fetchSuggestedStockPrices();
        } else {
          suggestedStocksPanel.classList.add('hidden');
        }
      }

      // Yatırım Adı akıllı otomatik doldurma (Auto-fill)
      if (type === 'Altın') {
        if (invNameInput) invNameInput.value = 'Gram Altın';
      } else if (type === 'Dolar') {
        if (invNameInput) invNameInput.value = 'Amerikan Doları (USD)';
      } else if (type === 'Euro') {
        if (invNameInput) invNameInput.value = 'Euro (EUR)';
      } else if (type === 'Hisse Senedi') {
        if (invStockSelect) {
          invStockSelect.value = '';
          invStockSelect.focus();
        }
        if (invNameInput) {
          invNameInput.value = '';
          invNameInput.placeholder = 'Örn: THYAO, ASELS, AKBNK, BIMAS';
        }
      }

      syncCurrentPriceWithRates();
    });
  }

  // Öneri Kartlarına Tıklayınca Form Alanlarının Doldurulması
  if (suggestedStocksPanel) {
    suggestedStocksPanel.addEventListener('click', (e) => {
      const card = e.target.closest('.stock-suggest-card');
      if (!card) return;

      const code = card.getAttribute('data-code');
      const price = card.getAttribute('data-price');

      if (invStockSelect) {
        // Dropdown değerini güncelle ve change olayını elle tetikle
        invStockSelect.value = code;
        invStockSelect.dispatchEvent(new Event('change'));
      } else {
        if (invNameInput) {
          invNameInput.value = code;
        }
        if (invCurrentPriceInput) {
          invCurrentPriceInput.value = price;
        }
      }

      // Miktar alanına odaklanarak kullanıcının hızlıca miktar yazmasını sağla
      const invAmountInput = document.getElementById('inv-amount');
      if (invAmountInput) {
        invAmountInput.focus();
      }

      // Hesaplama önizlemesini anında tetikle
      updateInvestmentPreview();

      showToast(`${code} hissesi seçildi. Güncel fiyat ve isim dolduruldu.`, 'success');
    });
  }

  // Yatırım Ekleme Formu Submit
  if (investmentForm) {
    investmentForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const token = localStorage.getItem('token');
      if (!token) return;

      const type = document.getElementById('inv-type').value;
      const name = document.getElementById('inv-name').value.trim();
      const amount = parseFloat(document.getElementById('inv-amount').value);
      const purchasePrice = parseFloat(document.getElementById('inv-purchase-price').value);
      const currentPrice = parseFloat(document.getElementById('inv-current-price').value);
      const date = document.getElementById('inv-date').value;
      const unit = type === 'Altın' ? document.getElementById('inv-unit').value : undefined;

      // Doğrulama
      if (!name) {
        showToast('Lütfen yatırım adını girin.', 'error');
        return;
      }
      if (isNaN(amount) || amount <= 0) {
        showToast('Lütfen geçerli ve sıfırdan büyük bir miktar girin.', 'error');
        return;
      }
      if (isNaN(purchasePrice) || purchasePrice < 0) {
        showToast('Lütfen geçerli bir alış fiyatı girin.', 'error');
        return;
      }
      if (isNaN(currentPrice) || currentPrice < 0) {
        showToast('Lütfen geçerli bir güncel fiyat girin.', 'error');
        return;
      }

      const btnSubmit = document.getElementById('btn-inv-submit');
      const originalText = btnSubmit.innerHTML;
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Ekleniyor...';

      try {
        const response = await fetch(`${BASE_URL}/investments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ type, name, amount, purchasePrice, currentPrice, date, unit })
        });

        const data = await response.json();

        if (response.ok) {
          showToast('Yatırım başarıyla portföye eklendi.', 'success');
          
          // Formu sıfırla - Seçili Yatırım Türünü Koru
          const selectedType = invTypeSelect ? invTypeSelect.value : 'Altın';
          
          // Miktar ve Alış Fiyatını temizle
          const invAmountInput = document.getElementById('inv-amount');
          const invPurchasePriceInput = document.getElementById('inv-purchase-price');
          if (invAmountInput) invAmountInput.value = '';
          if (invPurchasePriceInput) invPurchasePriceInput.value = '';

          // Yatırım Adı ve Güncel Fiyat alanlarını türe göre sıfırla
          const invCurrentPriceInput = document.getElementById('inv-current-price');
          if (selectedType === 'Hisse Senedi') {
            if (invNameInput) invNameInput.value = '';
            if (invCurrentPriceInput) invCurrentPriceInput.value = '';
            if (invStockSelect) invStockSelect.value = '';
          } else if (selectedType === 'Altın') {
            if (invNameInput) invNameInput.value = 'Gram Altın';
            if (invCurrentPriceInput) invCurrentPriceInput.value = MARKET_RATES.GOLD;
          } else if (selectedType === 'Dolar') {
            if (invNameInput) invNameInput.value = 'Amerikan Doları (USD)';
            if (invCurrentPriceInput) invCurrentPriceInput.value = MARKET_RATES.USD;
          } else if (selectedType === 'Euro') {
            if (invNameInput) invNameInput.value = 'Euro (EUR)';
            if (invCurrentPriceInput) invCurrentPriceInput.value = MARKET_RATES.EUR;
          }

          // Akıllı önizleme panelini gizle
          if (invPreviewBox) {
            invPreviewBox.classList.add('hidden');
          }

          // Tarihi bugüne geri sıfırla
          const invDateInput = document.getElementById('inv-date');
          if (invDateInput) {
            invDateInput.value = new Date().toISOString().split('T')[0];
          }

          // Seçim değiştiği veya form sıfırlandığı için birim alanını tekrar ayarla
          if (invTypeSelect && invUnitRow) {
            if (selectedType === 'Altın') {
              invUnitRow.classList.remove('hidden');
            } else {
              invUnitRow.classList.add('hidden');
            }
          }

          // Etiketleri sıfırla
          updateFormLabelsAndPlaceholders();

          // Listeyi ve bakiyeleri güncelle
          await fetchAndRenderInvestments();
        } else {
          showToast(data.message || 'Yatırım eklenemedi.', 'error');
        }
      } catch (error) {
        console.error('[FinTrack - Add Investment Error]', error);
        showToast('Bağlantı hatası! Yatırım eklenirken sorun oluştu.', 'error');
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = originalText;
      }
    });
  }


  // Gelir / Gider Ekleme Formu Submit
  if (transactionForm) {
    transactionForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const token = localStorage.getItem('token');
      if (!token) return;

      const amount = parseFloat(document.getElementById('tx-amount').value);
      const type = document.getElementById('tx-type').value;
      const category = document.getElementById('tx-category').value;
      const date = document.getElementById('tx-date').value;
      const description = document.getElementById('tx-description').value.trim();

      // Girdi doğrulama
      if (isNaN(amount) || amount <= 0) {
        showToast('Lütfen geçerli ve sıfırdan büyük bir miktar girin.', 'error');
        return;
      }

      const btnSubmit = document.getElementById('btn-tx-submit');
      const originalText = btnSubmit.innerHTML;
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Ekleniyor...';

      try {
        const response = await fetch(`${BASE_URL}/transactions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ type, category, amount, description, date })
        });

        const data = await response.json();

        if (response.ok) {
          showToast('İşlem başarıyla eklendi.', 'success');
          
          // Formu temizle
          transactionForm.reset();
          
          // Tarihi bugüne geri sıfırla
          const txDateInput = document.getElementById('tx-date');
          if (txDateInput) {
            txDateInput.value = new Date().toISOString().split('T')[0];
          }

          // Listeyi ve dinamik hesapları güncelle
          await fetchAndRenderTransactions();
        } else {
          showToast(data.message || 'İşlem eklenemedi.', 'error');
        }
      } catch (error) {
        console.error('[FinTrack - Add Transaction Error]', error);
        showToast('Bağlantı hatası! İşlem eklenirken sorun oluştu.', 'error');
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = originalText;
      }
    });
  }

  // ==========================================
  // 5.1. ŞİFRE GÖSTER / GİZLE ETKİLEŞİMİ
  // ==========================================
  const togglePasswordVisibility = (inputEl, btnEl) => {
    const iconEl = btnEl.querySelector('i');
    if (inputEl.type === 'password') {
      inputEl.type = 'text';
      iconEl.className = 'fa-regular fa-eye-slash';
    } else {
      inputEl.type = 'password';
      iconEl.className = 'fa-regular fa-eye';
    }
  };

  const loginPasswordInput = document.getElementById('login-password');
  const toggleLoginBtn = document.getElementById('toggle-login-password');
  if (toggleLoginBtn && loginPasswordInput) {
    toggleLoginBtn.addEventListener('click', () => {
      togglePasswordVisibility(loginPasswordInput, toggleLoginBtn);
    });
  }

  const registerPasswordInput = document.getElementById('register-password');
  const toggleRegisterBtn = document.getElementById('toggle-register-password');
  if (toggleRegisterBtn && registerPasswordInput) {
    toggleRegisterBtn.addEventListener('click', () => {
      togglePasswordVisibility(registerPasswordInput, toggleRegisterBtn);
    });
  }

  // ==========================================
  // GELİŞMİŞ ANALİZ VE FİLTRELEME SİSTEMİ
  // ==========================================
  
  // Aktif Filtre State
  let activeFilters = {
    timeframe: 'all',
    category: 'all',
    search: ''
  };

  /**
   * Tüm Analiz Verilerini Çek ve Arayüzü Çiz
   */
  async function fetchAndRenderAnalysisData() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      // 1. Aylık Özet Kartlarını Güncelle (API /analysis)
      const analysisResponse = await fetch(`${BASE_URL}/transactions/analysis`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const analysisData = await analysisResponse.json();

      if (analysisResponse.ok && analysisData.monthlyStats) {
        const stats = analysisData.monthlyStats;
        
        // Gelir / Gider Değerlerini Animasyonlu veya Düzgün Yazdır
        animateValue(monthlyIncomeValue, 0, stats.monthlyIncome, 800, val => `₺${val.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`);
        animateValue(monthlyExpenseValue, 0, stats.monthlyExpense, 800, val => `₺${val.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`);
        
        // Tasarruf Oranı Değeri ve Kart Stili
        monthlySavingsValue.textContent = `%${stats.monthlySavingsRate}`;
        
        // Durum Metni & İkon Seçimi
        let savingsStatusHTML = '';
        if (stats.monthlySavingsRate >= 20) {
          savingsStatusHTML = `<span class="savings-status-good"><i class="fa-solid fa-circle-check"></i> Harika Tasarruf Oranı</span>`;
          monthlySavingsCard.style.borderColor = 'rgba(16, 185, 129, 0.3)';
        } else if (stats.monthlySavingsRate > 0) {
          savingsStatusHTML = `<span class="savings-status-warning"><i class="fa-solid fa-circle-exclamation"></i> Geliştirilebilir</span>`;
          monthlySavingsCard.style.borderColor = 'rgba(245, 158, 11, 0.3)';
        } else {
          savingsStatusHTML = `<span class="savings-status-danger"><i class="fa-solid fa-triangle-exclamation"></i> Birikim Yapılamadı</span>`;
          monthlySavingsCard.style.borderColor = 'rgba(244, 63, 94, 0.3)';
        }
        monthlySavingsStatus.innerHTML = savingsStatusHTML;

        // En Çok Harcanan Kategori Kartı
        monthlyTopCatValue.textContent = stats.monthlyTopCategory;
        
        // Kategoriye uygun ikon seçimi
        let catIcon = 'fa-tags';
        if (stats.monthlyTopCategory === 'Market') catIcon = 'fa-basket-shopping';
        else if (stats.monthlyTopCategory === 'Fatura') catIcon = 'fa-file-invoice-dollar';
        else if (stats.monthlyTopCategory === 'Maaş') catIcon = 'fa-money-bill-wave';
        else if (stats.monthlyTopCategory === 'Eğitim') catIcon = 'fa-graduation-cap';
        else if (stats.monthlyTopCategory === 'Eğlence') catIcon = 'fa-gamepad';
        else if (stats.monthlyTopCategory === 'Ulaşım') catIcon = 'fa-bus';
        else if (stats.monthlyTopCategory === 'Yatırım') catIcon = 'fa-chart-line';
        else if (stats.monthlyTopCategory === 'Diğer') catIcon = 'fa-ellipsis';
        
        monthlyTopCatIcon.innerHTML = `<i class="fa-solid ${catIcon}"></i>`;
        monthlyTopCatStatus.textContent = stats.monthlyTopCategory === 'Harcama Yok' ? 'Harcama kaydı bulunamadı' : 'En çok harcama yapılan kategori';
      }

      // 2. Filtrelenmiş İşlemleri Çek (API /transactions ile query params)
      const queryParams = new URLSearchParams({
        timeframe: activeFilters.timeframe,
        category: activeFilters.category,
        search: activeFilters.search
      }).toString();

      const txResponse = await fetch(`${BASE_URL}/transactions?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const txData = await txResponse.json();

      if (txResponse.ok) {
        const transactions = txData.transactions || [];
        
        // İşlem sayısını güncelle
        analysisTxCounterText.textContent = `${transactions.length} İşlem Listeleniyor`;

        // Tabloyu Çiz
        renderFilteredTable(transactions);

        // Grafikleri Çiz/Güncelle
        renderFilteredCharts(transactions);
      }

    } catch (error) {
      console.error('[FinTrack - Fetch Analysis] Hatası:', error);
      showToast('Analiz verileri güncellenirken bir bağlantı hatası oluştu.', 'error');
    }
  }

  /**
   * Filtrelenmiş İşlemleri Tablo Olarak Çiz
   */
  function renderFilteredTable(transactions) {
    if (!analysisTableContainer) return;

    if (transactions.length === 0) {
      analysisTableContainer.innerHTML = `
        <div class="empty-state-notice">
          <i class="fa-solid fa-receipt empty-icon"></i>
          <p>Filtrelere uygun herhangi bir işlem bulunamadı.</p>
        </div>
      `;
      return;
    }

    let tableHTML = `
      <table class="analysis-table">
        <thead>
          <tr>
            <th>Tip</th>
            <th>Kategori</th>
            <th>Açıklama</th>
            <th>Miktar</th>
            <th>Tarih</th>
            <th>İşlem</th>
          </tr>
        </thead>
        <tbody>
    `;

    transactions.forEach(tx => {
      // Tip rozeti
      const typeBadge = tx.type === 'income' 
        ? `<span class="badge-type badge-type-income"><i class="fa-solid fa-arrow-down-long"></i> Gelir</span>`
        : `<span class="badge-type badge-type-expense"><i class="fa-solid fa-arrow-up-long"></i> Gider</span>`;

      // Kategori ikonu
      let catIcon = 'fa-tag';
      if (tx.category === 'Market') catIcon = 'fa-basket-shopping';
      else if (tx.category === 'Fatura') catIcon = 'fa-file-invoice-dollar';
      else if (tx.category === 'Maaş') catIcon = 'fa-money-bill-wave';
      else if (tx.category === 'Eğitim') catIcon = 'fa-graduation-cap';
      else if (tx.category === 'Eğlence') catIcon = 'fa-gamepad';
      else if (tx.category === 'Ulaşım') catIcon = 'fa-bus';
      else if (tx.category === 'Yatırım') catIcon = 'fa-chart-line';
      else if (tx.category === 'Diğer') catIcon = 'fa-ellipsis';

      let categoryTag = `<span class="table-category-tag"><i class="fa-solid ${catIcon}"></i> ${tx.category}</span>`;

      if (tx.isInvestment && tx.investmentType) {
        let badgeText = 'Yatırım';
        let badgeClass = 'badge-yatirim';
        if (tx.investmentType === 'Hisse Senedi') {
          badgeText = 'Hisse';
          badgeClass = 'badge-hisse';
        } else if (tx.investmentType === 'Altın') {
          badgeText = 'Altın';
          badgeClass = 'badge-altin';
        } else if (tx.investmentType === 'Dolar' || tx.investmentType === 'Euro') {
          badgeText = 'Döviz';
          badgeClass = 'badge-doviz';
        }
        categoryTag += ` <span class="tx-badge ${badgeClass}" style="margin-left: 6px; font-size: 0.7rem; padding: 2px 6px; border-radius: 4px; font-weight: 600; display: inline-flex; align-items: center; border: 1px solid currentColor;">${badgeText}</span>`;
      }

      // Miktar
      const amountClass = tx.type === 'income' ? 'income' : 'expense';
      const amountPrefix = tx.type === 'income' ? '+' : '-';
      const amountHTML = `<span class="table-amount ${amountClass}">${amountPrefix}₺${tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>`;

      // Tarih formatı
      const formattedDate = new Date(tx.date).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });

      tableHTML += `
        <tr>
          <td>${typeBadge}</td>
          <td>${categoryTag}</td>
          <td style="font-weight: 500;">${tx.description || '-'}</td>
          <td>${amountHTML}</td>
          <td style="color: var(--text-muted); font-weight: 500;">${formattedDate}</td>
          <td>
            <button class="btn-delete-tx btn-delete-analysis-tx" data-id="${tx._id}" title="İşlemi Sil">
              <i class="fa-solid fa-trash"></i>
            </button>
          </td>
        </tr>
      `;
    });

    tableHTML += `
        </tbody>
      </table>
    `;

    analysisTableContainer.innerHTML = tableHTML;

    // Silme butonlarına event listener ekle
    const deleteButtons = analysisTableContainer.querySelectorAll('.btn-delete-analysis-tx');
    deleteButtons.forEach(btn => {
      btn.addEventListener('click', async () => {
        const txId = btn.getAttribute('data-id');
        if (confirm('Bu işlemi silmek istediğinize emin misiniz?')) {
          await deleteTransactionRecord(txId);
        }
      });
    });
  }

  // Not: deleteTransactionRecord fonksiyonu yukarıda tanımlanmıştır ve tüm arayüz için oradaki tanım kullanılmaktadır.

  /**
   * Filtrelenmiş Verilere Göre Grafikleri Çiz / Güncelle
   */
  function renderFilteredCharts(transactions) {
    // 1. Kategori Bazlı Gider Dağılımını Hesapla (Doughnut)
    const categoryExpenses = {
      Market: 0,
      Fatura: 0,
      Maaş: 0,
      Eğitim: 0,
      Eğlence: 0,
      Ulaşım: 0,
      Yatırım: 0,
      Diğer: 0
    };

    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(tx => {
      if (tx.type === 'expense') {
        totalExpense += tx.amount;
        if (categoryExpenses[tx.category] !== undefined) {
          categoryExpenses[tx.category] += tx.amount;
        } else {
          categoryExpenses['Diğer'] += tx.amount;
        }
      } else if (tx.type === 'income') {
        totalIncome += tx.amount;
      }
    });

    // Grafik renk paleti (Uyumlu premium renkler)
    const chartColors = [
      '#06b6d4', // Market - Neon Cyan
      '#f59e0b', // Fatura - Amber
      '#10b981', // Maaş - Emerald
      '#6366f1', // Eğitim - Indigo
      '#ec4899', // Eğlence - Pink
      '#8b5cf6', // Ulaşım - Purple
      '#3b82f6', // Yatırım - Blue
      '#6b7280'  // Diğer - Gray
    ];

    // Canvas Elementleri
    const catCanvas = document.getElementById('analysis-category-chart');
    const compCanvas = document.getElementById('analysis-compare-chart');
    
    if (!catCanvas || !compCanvas) return;

    // --- Doughnut Grafik (Kategori Dağılımı) ---
    if (analysisCategoryChart) {
      analysisCategoryChart.destroy();
    }

    const categories = Object.keys(categoryExpenses);
    const categoryData = Object.values(categoryExpenses);
    const hasExpenses = categoryData.some(val => val > 0);

    analysisCategoryChart = new Chart(catCanvas, {
      type: 'doughnut',
      data: {
        labels: categories,
        datasets: [{
          data: hasExpenses ? categoryData : [1], // Boş durum için görsel dolgu
          backgroundColor: hasExpenses ? chartColors : ['rgba(255,255,255,0.05)'],
          borderWidth: 2,
          borderColor: '#0b1120',
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: '#9ca3af',
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' },
              padding: 12
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                if (!hasExpenses) return 'Harcama Kaydı Yok';
                const label = context.label || '';
                const val = context.raw || 0;
                const percentage = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
                return ` ${label}: ₺${val.toLocaleString('tr-TR')} (${percentage}%)`;
              }
            }
          }
        },
        cutout: '65%'
      }
    });

    // --- Bar Grafik (Gelir vs Gider Karşılaştırması) ---
    if (analysisCompareChart) {
      analysisCompareChart.destroy();
    }

    analysisCompareChart = new Chart(compCanvas, {
      type: 'bar',
      data: {
        labels: ['Gelir', 'Gider'],
        datasets: [{
          data: [totalIncome, totalExpense],
          backgroundColor: [
            'rgba(16, 185, 129, 0.85)', // Yeşil Gelir
            'rgba(244, 63, 94, 0.85)'   // Kırmızı Gider
          ],
          borderColor: [
            '#10b981',
            '#f43f5e'
          ],
          borderWidth: 1,
          borderRadius: 6,
          barThickness: 45
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ` Toplam: ₺${context.raw.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#9ca3af',
              font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' }
            }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: {
              color: '#9ca3af',
              font: { family: 'Plus Jakarta Sans', size: 11 }
            }
          }
        }
      }
    });
  }

  // ==========================================
  // ETKİLEŞİM VE DİNLEYİCİLER (LISTENERS)
  // ==========================================

  // Filtre Değişim Olay Dinleyicileri
  if (analysisTimeframe) {
    analysisTimeframe.addEventListener('change', (e) => {
      activeFilters.timeframe = e.target.value;
      fetchAndRenderAnalysisData();
    });
  }

  if (analysisCategory) {
    analysisCategory.addEventListener('change', (e) => {
      activeFilters.category = e.target.value;
      fetchAndRenderAnalysisData();
    });
  }

  // Debounced Arama Kutusu Girdisi (300ms)
  let searchDebounceTimeout = null;
  if (analysisSearchInput) {
    analysisSearchInput.addEventListener('input', (e) => {
      clearTimeout(searchDebounceTimeout);
      searchDebounceTimeout = setTimeout(() => {
        activeFilters.search = e.target.value.trim();
        fetchAndRenderAnalysisData();
      }, 300);
    });
  }

  // PDF Raporunu İndir Buton Olayı
  if (btnExportPdf) {
    btnExportPdf.addEventListener('click', async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      const originalText = btnExportPdf.innerHTML;
      btnExportPdf.disabled = true;
      btnExportPdf.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Hazırlanıyor...';

      try {
        const queryParams = new URLSearchParams({
          timeframe: activeFilters.timeframe,
          category: activeFilters.category,
          search: activeFilters.search
        }).toString();

        const [txResponse, invResponse] = await Promise.all([
          fetch(`${BASE_URL}/transactions?${queryParams}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`${BASE_URL}/investments`, {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);

        if (!txResponse.ok) {
          throw new Error('İşlem verileri alınamadı.');
        }

        const resData = await txResponse.json();
        const transactions = resData.transactions || [];

        let investments = [];
        if (invResponse.ok) {
          const invData = await invResponse.json();
          investments = invData.investments || [];
        }

        // Yatırım Özeti Verilerini Hesapla
        let stockTotal = 0;
        let goldTotal = 0;
        let currencyTotal = 0;
        let cryptoTotal = 0;
        let totalPortfolioVal = 0;

        investments.forEach(inv => {
          const amount = Number(inv.amount) || 0;
          const currentPrice = Number(inv.currentPrice) || 0;
          const val = amount * currentPrice;
          totalPortfolioVal += val;
          if (inv.type === 'Hisse Senedi') {
            stockTotal += val;
          } else if (inv.type === 'Altın') {
            goldTotal += val;
          } else if (inv.type === 'Dolar' || inv.type === 'Euro') {
            currencyTotal += val;
          } else if (inv.type === 'Kripto') {
            cryptoTotal += val;
          }
        });

        const investmentTypes = [
          { name: 'Hisse Senedi', value: stockTotal },
          { name: 'Altın', value: goldTotal },
          { name: 'Döviz', value: currencyTotal },
          { name: 'Kripto', value: cryptoTotal }
        ];
        investmentTypes.sort((a, b) => b.value - a.value);
        const largestType = investmentTypes[0].value > 0 ? investmentTypes[0].name : 'Belirtilmedi';

        // DOM'dan Cari Değerleri Al (Undefined/null için güvenli fallback kullan)
        const netBalance = document.getElementById('net-balance-value')?.textContent || '₺0,00';
        const invValue = document.getElementById('inv-total-value')?.textContent || '₺0,00';
        const invCost = document.getElementById('inv-total-cost')?.textContent || '₺0,00';
        const invProfit = document.getElementById('inv-total-profit')?.textContent || '₺0,00';
        const monthlyIncome = document.getElementById('monthly-income-value')?.textContent || '₺0,00';
        const monthlyExpense = document.getElementById('monthly-expense-value')?.textContent || '₺0,00';
        const monthlySavings = document.getElementById('monthly-savings-value')?.textContent || '0%';
        const monthlyTopCategory = document.getElementById('monthly-top-cat-value')?.textContent || 'Harcama Yok';

        // jsPDF Belgesi Oluştur
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');

        // Font durumu kontrolü
        const hasUnicode = !!window.robotoFontRegular;
        if (hasUnicode) {
          doc.addFileToVFS('Roboto-Regular.ttf', window.robotoFontRegular);
          doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
          
          doc.addFileToVFS('Roboto-Medium.ttf', window.robotoFontMedium);
          doc.addFont('Roboto-Medium.ttf', 'Roboto', 'bold');
          
          doc.setFont('Roboto', 'normal');
        } else {
          doc.setFont('helvetica', 'normal');
        }

        const safeNetBalance = makeTextSafeForPDF(netBalance, hasUnicode);
        const safeInvValue = makeTextSafeForPDF(invValue, hasUnicode);
        const safeInvCost = makeTextSafeForPDF(invCost, hasUnicode);
        const safeInvProfit = makeTextSafeForPDF(invProfit, hasUnicode);
        const safeMonthlyIncome = makeTextSafeForPDF(monthlyIncome, hasUnicode);
        const safeMonthlyExpense = makeTextSafeForPDF(monthlyExpense, hasUnicode);
        const safeMonthlySavings = makeTextSafeForPDF(monthlySavings, hasUnicode);
        const safeMonthlyTopCategory = makeTextSafeForPDF(monthlyTopCategory, hasUnicode);

        // ================= PAGE 1 =================
        // 1. Şık ve Profesyonel Header (Neon Cyan Şerit)
        doc.setFillColor(6, 182, 212); // #06b6d4 - Cyan
        doc.rect(0, 0, 210, 30, 'F');

        doc.setTextColor(255, 255, 255);
        setPdfFont(doc, 'bold', 22, hasUnicode);
        doc.text("FinTrack", 15, 20);

        setPdfFont(doc, 'normal', 9, hasUnicode);
        doc.text(makeTextSafeForPDF("AKILLI FİNANSAL ANALİZ VE PORTFÖY RAPORU", hasUnicode), 15, 26);

        // Tarih Bilgisi
        const todayDate = new Date().toLocaleDateString('tr-TR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        setPdfFont(doc, 'normal', 9, hasUnicode);
        doc.text(makeTextSafeForPDF(`Rapor Tarihi: ${todayDate}`, hasUnicode), 145, 20);

        // 2. Genel Bilanço Özet Bölümü
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 38, 195, 38);

        setPdfFont(doc, 'bold', 12, hasUnicode);
        doc.setTextColor(15, 23, 42); // Antrasit
        doc.text(makeTextSafeForPDF("1. GENEL BİLANÇO VE YATIRIM DURUMU", hasUnicode), 15, 46);

        // Bakiye & Portföy Kartları (2x2 Grid)
        // Kart 1: Net Bakiye
        doc.setFillColor(248, 250, 252);
        doc.rect(15, 52, 85, 20, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.rect(15, 52, 85, 20, 'S');
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Net Bakiye", hasUnicode), 20, 58);
        setPdfFont(doc, 'bold', 13, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(safeNetBalance, 20, 67);

        // Kart 2: Portföy Değeri
        doc.setFillColor(248, 250, 252);
        doc.rect(110, 52, 85, 20, 'F');
        doc.rect(110, 52, 85, 20, 'S');
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Yatırım Portföy Değeri (Güncel)", hasUnicode), 115, 58);
        setPdfFont(doc, 'bold', 13, hasUnicode);
        doc.setTextColor(6, 182, 212); // Cyan
        doc.text(safeInvValue, 115, 67);

        // Kart 3: Portföy Maliyeti
        doc.setFillColor(248, 250, 252);
        doc.rect(15, 78, 85, 20, 'F');
        doc.rect(15, 78, 85, 20, 'S');
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Hesaplanan Tutar", hasUnicode), 20, 84);
        setPdfFont(doc, 'bold', 13, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(safeInvCost, 20, 93);

        // Kart 4: Portföy Kar/Zarar
        doc.setFillColor(248, 250, 252);
        doc.rect(110, 78, 85, 20, 'F');
        doc.rect(110, 78, 85, 20, 'S');
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Yatırım Kar / Zarar", hasUnicode), 115, 84);
        
        const invProfitText = invProfit || '₺0,00';
        const isProfit = !invProfitText.includes('-');
        const profitColor = isProfit ? [16, 185, 129] : [244, 63, 94]; // Yeşil ya da Kırmızı
        setPdfFont(doc, 'bold', 13, hasUnicode);
        doc.setTextColor(profitColor[0], profitColor[1], profitColor[2]);
        doc.text(safeInvProfit, 115, 93);

        // 3. Dönemsel Akış & Bütçe Analizi (Gelir vs Gider)
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 105, 195, 105);

        setPdfFont(doc, 'bold', 12, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF("2. DÖNEMSEL BÜTÇE VE AKIŞ ANALİZİ", hasUnicode), 15, 113);

        // Kartlar (3'lü Grid)
        // Kart A: Dönemsel Gelir
        doc.setFillColor(248, 250, 252);
        doc.rect(15, 119, 55, 20, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.rect(15, 119, 55, 20, 'S');
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Dönemsel Gelir", hasUnicode), 19, 125);
        setPdfFont(doc, 'bold', 12, hasUnicode);
        doc.setTextColor(16, 185, 129); // Yeşil
        doc.text(safeMonthlyIncome, 19, 134);

        // Kart B: Dönemsel Gider
        doc.setFillColor(248, 250, 252);
        doc.rect(77, 119, 56, 20, 'F');
        doc.rect(77, 119, 56, 20, 'S');
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Dönemsel Gider", hasUnicode), 81, 125);
        setPdfFont(doc, 'bold', 12, hasUnicode);
        doc.setTextColor(244, 63, 94); // Kırmızı
        doc.text(safeMonthlyExpense, 81, 134);

        // Kart C: Tasarruf Oranı
        doc.setFillColor(248, 250, 252);
        doc.rect(140, 119, 55, 20, 'F');
        doc.rect(140, 119, 55, 20, 'S');
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Aylık Tasarruf Oranı", hasUnicode), 144, 125);
        setPdfFont(doc, 'bold', 12, hasUnicode);
        doc.setTextColor(99, 102, 241); // Indigo
        doc.text(safeMonthlySavings, 144, 134);

        // 4. Görsel Finansal Grafikler
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 146, 195, 146);

        setPdfFont(doc, 'bold', 12, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF("3. FİNANSAL GRAFİKLER VE GÖRSEL ANALİZ", hasUnicode), 15, 154);

        // Grafikleri Base64 Olarak Aktar ve PDF'e Çiz
        let hasCompareImg = false;
        let hasCategoryImg = false;

        try {
          if (analysisCompareChart) {
            const compareImg = analysisCompareChart.toBase64Image();
            doc.addImage(compareImg, 'PNG', 15, 160, 85, 55);
            hasCompareImg = true;
          }
        } catch (err) {
          console.error('[PDF Export] Compare chart image error:', err);
        }

        try {
          if (analysisCategoryChart) {
            const categoryImg = analysisCategoryChart.toBase64Image();
            doc.addImage(categoryImg, 'PNG', 110, 160, 85, 55);
            hasCategoryImg = true;
          }
        } catch (err) {
          console.error('[PDF Export] Category chart image error:', err);
        }

        if (!hasCompareImg && !hasCategoryImg) {
          setPdfFont(doc, 'italic', 10, hasUnicode);
          doc.setTextColor(100, 116, 139);
          doc.text(makeTextSafeForPDF("Aktif bütçe karşılaştırma ve kategori analiz grafiği bulunamadı.", hasUnicode), 20, 175);
        } else {
          // Alt etiketler
          setPdfFont(doc, 'bold', 8.5, hasUnicode);
          doc.setTextColor(100, 116, 139);
          if (hasCompareImg) doc.text(makeTextSafeForPDF("Gelir / Gider Karşılaştırması", hasUnicode), 35, 220);
          if (hasCategoryImg) doc.text(makeTextSafeForPDF("Kategori Bazlı Harcama Dağılımı", hasUnicode), 125, 220);
        }

        // 5. Yatırım Portföy Özeti (Sade ve Profesyonel)
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 224, 195, 224);

        setPdfFont(doc, 'bold', 12, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF("4. YATIRIM PORTFÖY ÖZETİ", hasUnicode), 15, 232);

        // Yatırım Özeti Grid Kutusu
        doc.setFillColor(248, 250, 252);
        doc.rect(15, 236, 180, 26, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.rect(15, 236, 180, 26, 'S');

        // Column 1 (x = 20)
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Portföy Değeri", hasUnicode), 20, 242);
        setPdfFont(doc, 'bold', 10.5, hasUnicode);
        doc.setTextColor(6, 182, 212); // Cyan / Portföy Mavi
        doc.text(makeTextSafeForPDF(`₺${totalPortfolioVal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`, hasUnicode), 20, 247);

        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("En Büyük Yatırım Türü", hasUnicode), 20, 253);
        setPdfFont(doc, 'bold', 10.5, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF(largestType, hasUnicode), 20, 258);

        // Column 2 (x = 80)
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Hisse Senedi", hasUnicode), 80, 242);
        setPdfFont(doc, 'bold', 10.5, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF(`₺${stockTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`, hasUnicode), 80, 247);

        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Döviz Yatırımı", hasUnicode), 80, 253);
        setPdfFont(doc, 'bold', 10.5, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF(`₺${currencyTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`, hasUnicode), 80, 258);

        // Column 3 (x = 140)
        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Altın Yatırımı", hasUnicode), 140, 242);
        setPdfFont(doc, 'bold', 10.5, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF(`₺${goldTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`, hasUnicode), 140, 247);

        setPdfFont(doc, 'normal', 8, hasUnicode);
        doc.setTextColor(100, 116, 139);
        doc.text(makeTextSafeForPDF("Toplam Kripto Yatırımı", hasUnicode), 140, 253);
        setPdfFont(doc, 'bold', 10.5, hasUnicode);
        doc.setTextColor(15, 23, 42);
        doc.text(makeTextSafeForPDF(`₺${cryptoTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`, hasUnicode), 140, 258);

        // ================= PAGE 2 =================
        doc.addPage();

        // Page 2 Header (Neon Cyan Şerit)
        doc.setFillColor(6, 182, 212);
        doc.rect(0, 0, 210, 15, 'F');
        doc.setTextColor(255, 255, 255);
        setPdfFont(doc, 'bold', 11, hasUnicode);
        doc.text(makeTextSafeForPDF("FinTrack - DETAYLI İŞLEM LİSTESİ VE RAPOR DÖKÜMÜ", hasUnicode), 15, 10);

        // Rapor Filtre Durum Bilgisi
        let timeframeLabel = "Tüm Zamanlar";
        if (activeFilters.timeframe === 'daily') timeframeLabel = 'Günlük (Bugün)';
        else if (activeFilters.timeframe === 'weekly') timeframeLabel = 'Haftalık (Son 7 Gün)';
        else if (activeFilters.timeframe === 'monthly') timeframeLabel = 'Aylık (Son 30 Gün)';

        let categoryLabel = activeFilters.category === 'all' ? 'Tüm Kategoriler' : activeFilters.category;
        let searchLabel = activeFilters.search ? `"${activeFilters.search}"` : 'Yok';

        doc.setTextColor(100, 116, 139);
        setPdfFont(doc, 'normal', 8.5, hasUnicode);
        doc.text(makeTextSafeForPDF(`Uygulanan Filtreler -> Zaman Dilimi: ${timeframeLabel} | Kategori: ${categoryLabel} | Arama Kelimesi: ${searchLabel}`, hasUnicode), 15, 24);

        // Detaylı Bütçe İşlemleri Tablosu
        let startY = 28;
        doc.setFillColor(15, 23, 42); // Antrasit Tablo Başlığı
        doc.rect(15, startY, 180, 8, 'F');

        setPdfFont(doc, 'bold', 9, hasUnicode);
        doc.setTextColor(255, 255, 255);
        doc.text(makeTextSafeForPDF("Tarih", hasUnicode), 18, startY + 5.5);
        doc.text(makeTextSafeForPDF("Tür", hasUnicode), 42, startY + 5.5);
        doc.text(makeTextSafeForPDF("Kategori", hasUnicode), 65, startY + 5.5);
        doc.text(makeTextSafeForPDF("Açıklama", hasUnicode), 95, startY + 5.5);
        doc.text(makeTextSafeForPDF("Tutar", hasUnicode), 168, startY + 5.5);

        let currentY = startY + 8;
        let pageNum = 2;

        if (transactions.length === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(15, currentY, 180, 12, 'F');
          doc.setDrawColor(226, 232, 240);
          doc.rect(15, currentY, 180, 12, 'S');
          setPdfFont(doc, 'italic', 9, hasUnicode);
          doc.setTextColor(148, 163, 184);
          doc.text(makeTextSafeForPDF("Filtrelere uygun herhangi bir bütçe veya harcama kaydı bulunamadı.", hasUnicode), 20, currentY + 7.5);
        } else {
          transactions.forEach((tx, idx) => {
            // Sayfa sonu kontrolü
            if (currentY > 262) {
              doc.addPage();
              pageNum++;

              // Yeni Sayfa Header Şeridi
              doc.setFillColor(6, 182, 212);
              doc.rect(0, 0, 210, 15, 'F');
              doc.setTextColor(255, 255, 255);
              setPdfFont(doc, 'bold', 11, hasUnicode);
              doc.text(makeTextSafeForPDF(`FinTrack - DETAYLI İŞLEM LİSTESİ (Sayfa ${pageNum})`, hasUnicode), 15, 10);

              // Tablo Başlıklarını Yeniden Çiz
              startY = 22;
              doc.setFillColor(15, 23, 42);
              doc.rect(15, startY, 180, 8, 'F');
              setPdfFont(doc, 'bold', 9, hasUnicode);
              doc.setTextColor(255, 255, 255);
              doc.text(makeTextSafeForPDF("Tarih", hasUnicode), 18, startY + 5.5);
              doc.text(makeTextSafeForPDF("Tür", hasUnicode), 42, startY + 5.5);
              doc.text(makeTextSafeForPDF("Kategori", hasUnicode), 65, startY + 5.5);
              doc.text(makeTextSafeForPDF("Açıklama", hasUnicode), 95, startY + 5.5);
              doc.text(makeTextSafeForPDF("Tutar", hasUnicode), 168, startY + 5.5);

              currentY = startY + 8;
            }

            // Zebra Şerit Arka Planı
            if (idx % 2 === 0) {
              doc.setFillColor(248, 250, 252);
            } else {
              doc.setFillColor(255, 255, 255);
            }
            doc.rect(15, currentY, 180, 8, 'F');
            doc.setDrawColor(241, 245, 249);
            doc.rect(15, currentY, 180, 8, 'S');

            // Yazıları Yazdır
            setPdfFont(doc, 'normal', 8.5, hasUnicode);
            doc.setTextColor(51, 65, 85);

            // 1. Tarih
            const txDate = tx.date ? new Date(tx.date).toLocaleDateString('tr-TR') : '-';
            doc.text(makeTextSafeForPDF(txDate, hasUnicode), 18, currentY + 5.5);

            // 2. Tür (Gelir ise Yeşil, Gider ise Kırmızı)
            const typeStr = tx.type === 'income' ? 'Gelir' : 'Gider';
            if (tx.type === 'income') doc.setTextColor(16, 185, 129);
            else doc.setTextColor(239, 68, 68);
            doc.text(makeTextSafeForPDF(typeStr, hasUnicode), 42, currentY + 5.5);

            // 3. Kategori
            doc.setTextColor(51, 65, 85);
            doc.text(makeTextSafeForPDF(tx.category || '-', hasUnicode), 65, currentY + 5.5);

            // 4. Açıklama (Çok uzunsa kes)
            const desc = tx.description || '-';
            const truncatedDesc = desc.length > 36 ? desc.substring(0, 34) + '...' : desc;
            doc.text(makeTextSafeForPDF(truncatedDesc, hasUnicode), 95, currentY + 5.5);

            // 5. Tutar (Gelir ise +, Gider ise -)
            const amountPrefix = tx.type === 'income' ? '+' : '-';
            const amountVal = typeof tx.amount === 'number' ? tx.amount : 0;
            const amountStr = `${amountPrefix} ₺${amountVal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`;
            if (tx.type === 'income') doc.setTextColor(16, 185, 129);
            else doc.setTextColor(15, 23, 42);
            doc.text(makeTextSafeForPDF(amountStr, hasUnicode), 168, currentY + 5.5);

            currentY += 8;
          });
        }

        // ================= DİNAMİK ALTBİLGİ VE SAYFA NUMARALARI POST-PROCESSING =================
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          doc.setPage(i);
          
          // Alt çizgi çek
          doc.setDrawColor(226, 232, 240);
          doc.line(15, 270, 195, 270);
          
          setPdfFont(doc, 'normal', 8, hasUnicode);
          doc.setTextColor(148, 163, 184);
          
          const footerLeft = `Sayfa ${i} / ${totalPages} | FinTrack Akıllı Bilanço Raporu`;
          const footerRight = "FinTrack otomatik finansal veri derleme ve koruma altyapısı ile hazırlanmıştır.";
          
          doc.text(makeTextSafeForPDF(footerLeft, hasUnicode), 15, 276);
          doc.text(makeTextSafeForPDF(footerRight, hasUnicode), 95, 276);
        }

        // Belgeyi Kaydet ve İndir
        doc.save(`fintrack_finansal_analiz_raporu_${new Date().toISOString().split('T')[0]}.pdf`);
        showToast('Finansal analiz raporu PDF olarak başarıyla indirildi.', 'success');

      } catch (error) {
        console.error('[FinTrack - PDF Export Error]', error);
        showToast('PDF raporu oluşturulurken bir hata oluştu.', 'error');
      } finally {
        btnExportPdf.disabled = false;
        btnExportPdf.innerHTML = originalText;
      }
    });
  }

  // ==========================================
  // KULLANICI AYARLARI VE KİŞİSELLEŞTİRME SİSTEMİ
  // ==========================================

  /**
   * Sayfa yüklendiğinde veya tema değiştiğinde buton durumlarını senkronize et
   */
  function initializeThemeUI() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
      if (btnThemeLight) btnThemeLight.classList.add('active');
      if (btnThemeDark) btnThemeDark.classList.remove('active');
    } else {
      document.body.classList.remove('light-theme');
      if (btnThemeDark) btnThemeDark.classList.add('active');
      if (btnThemeLight) btnThemeLight.classList.remove('active');
    }
  }

  // Koyu Tema Buton Tıklama Olayı
  if (btnThemeDark) {
    btnThemeDark.addEventListener('click', () => {
      document.body.classList.remove('light-theme');
      localStorage.setItem('theme', 'dark');
      btnThemeDark.classList.add('active');
      btnThemeLight.classList.remove('active');
      showToast('Koyu tema aktif edildi.', 'success');
    });
  }

  // Açık Tema Buton Tıklama Olayı
  if (btnThemeLight) {
    btnThemeLight.addEventListener('click', () => {
      document.body.classList.add('light-theme');
      localStorage.setItem('theme', 'light');
      btnThemeLight.classList.add('active');
      btnThemeDark.classList.remove('active');
      showToast('Açık tema aktif edildi.', 'success');
    });
  }

  /**
   * Ayarlar Sayfasındaki Girdileri Cari Kullanıcı Bilgileriyle Doldur
   */
  async function fillSettingsFields() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (response.ok && data.user) {
        const user = data.user;
        
        // Form girdilerini doldur
        if (settingsName) settingsName.value = user.name || '';
        if (settingsEmail) settingsEmail.value = user.email || '';
        
        // Sol profil kartını güncelle
        if (settingsDisplayName) settingsDisplayName.textContent = user.name || 'Kullanıcı';
        if (settingsDisplayEmail) settingsDisplayEmail.textContent = user.email || '';
        
        // İsmin baş harfini avatar alanına ata
        if (settingsAvatarCircle) {
          settingsAvatarCircle.textContent = user.name ? user.name.trim().charAt(0).toUpperCase() : 'U';
        }
      }
    } catch (error) {
      console.error('[FinTrack - Fetch Profile Info] Hatası:', error);
      showToast('Kullanıcı bilgileri sunucudan alınamadı.', 'error');
    }
  }

  // Profil Formu Güncelleme Olayı
  if (settingsProfileForm) {
    settingsProfileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = localStorage.getItem('token');
      if (!token) return;

      const name = settingsName.value.trim();
      const email = settingsEmail.value.trim();
      const btnSave = document.getElementById('btn-save-profile');
      const originalText = btnSave.innerHTML;

      btnSave.disabled = true;
      btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Kaydediliyor...';

      try {
        const response = await fetch(`${BASE_URL}/auth/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ name, email })
        });

        const data = await response.json();

        if (response.ok) {
          showToast('Profil bilgileriniz başarıyla güncellendi.', 'success');
          
          // Header profil alanlarını da anlık olarak güncelle
          if (userDisplayName) userDisplayName.textContent = name;
          if (headerUserName) headerUserName.textContent = name;
          if (headerAvatar) headerAvatar.textContent = name.charAt(0).toUpperCase();
          
          // Ayarlar profil widget'ını güncelle
          if (settingsDisplayName) settingsDisplayName.textContent = name;
          if (settingsDisplayEmail) settingsDisplayEmail.textContent = email;
          if (settingsAvatarCircle) settingsAvatarCircle.textContent = name.charAt(0).toUpperCase();
        } else {
          showToast(data.message || 'Profil güncellenemedi.', 'error');
        }
      } catch (error) {
        console.error('[FinTrack - Profile Update Error]', error);
        showToast('Bağlantı hatası! Lütfen internetinizi kontrol edin.', 'error');
      } finally {
        btnSave.disabled = false;
        btnSave.innerHTML = originalText;
      }
    });
  }

  // Güvenlik & Şifre Değiştirme Formu Olayı
  if (settingsSecurityForm) {
    settingsSecurityForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = localStorage.getItem('token');
      if (!token) return;

      const oldPassword = settingsOldPassword.value;
      const newPassword = settingsNewPassword.value;
      const confirmPassword = settingsConfirmPassword.value;
      const btnUpdate = document.getElementById('btn-update-password');
      const originalText = btnUpdate.innerHTML;

      // Temel kontroller
      if (newPassword.length < 6) {
        showToast('Yeni şifreniz en az 6 karakterden oluşmalıdır.', 'error');
        return;
      }

      if (newPassword !== confirmPassword) {
        showToast('Yeni şifreler eşleşmiyor. Lütfen kontrol edin.', 'error');
        return;
      }

      btnUpdate.disabled = true;
      btnUpdate.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Güncelleniyor...';

      try {
        const response = await fetch(`${BASE_URL}/auth/change-password`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ oldPassword, newPassword })
        });

        const data = await response.json();

        if (response.ok) {
          showToast('Şifreniz başarıyla değiştirildi.', 'success');
          // Form girdilerini temizle
          settingsOldPassword.value = '';
          settingsNewPassword.value = '';
          settingsConfirmPassword.value = '';
        } else {
          showToast(data.message || 'Şifre değiştirilemedi.', 'error');
        }
      } catch (error) {
        console.error('[FinTrack - Change Password Error]', error);
        showToast('Bağlantı hatası! Şifre güncellenemedi.', 'error');
      } finally {
        btnUpdate.disabled = false;
        btnUpdate.innerHTML = originalText;
      }
    });
  }

  // Ayarlar Şifre Göster/Gizle Düğmeleri
  const setupSettingsPasswordToggle = (inputEl, btnEl) => {
    if (!btnEl || !inputEl) return;
    btnEl.addEventListener('click', () => {
      const iconEl = btnEl.querySelector('i');
      if (inputEl.type === 'password') {
        inputEl.type = 'text';
        iconEl.className = 'fa-regular fa-eye-slash';
      } else {
        inputEl.type = 'password';
        iconEl.className = 'fa-regular fa-eye';
      }
    });
  };

  setupSettingsPasswordToggle(settingsOldPassword, document.getElementById('toggle-old-password'));
  setupSettingsPasswordToggle(settingsNewPassword, document.getElementById('toggle-new-password'));
  setupSettingsPasswordToggle(settingsConfirmPassword, document.getElementById('toggle-confirm-password'));

  /**
   * Akıllı Finansal Önerileri ve Sağlık Skorunu Çekip Arayüze Yansıtır
   */
  async function fetchAndRenderSuggestions() {
    const token = localStorage.getItem('token');
    if (!token) return;

    const healthScoreRing = document.getElementById('health-score-ring');
    const healthScoreText = document.getElementById('health-score-text');
    const healthScoreLabel = document.getElementById('health-score-label');
    const suggestionsListContainer = document.getElementById('dashboard-suggestions-list');

    if (!healthScoreRing || !healthScoreText || !healthScoreLabel || !suggestionsListContainer) return;

    try {
      const response = await fetch(`${BASE_URL}/transactions/suggestions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const resData = await response.json();

      if (response.ok && resData.data) {
        const { healthScore, suggestions } = resData.data;

        // 1. Skoru Animasyonlu Olarak Yazdır
        let currentScore = 0;
        const targetScore = healthScore;
        const duration = 800; // ms
        const stepTime = Math.max(Math.floor(duration / (targetScore || 1)), 10);
        
        const timer = setInterval(() => {
          if (currentScore >= targetScore) {
            clearInterval(timer);
            healthScoreText.textContent = targetScore;
          } else {
            currentScore++;
            healthScoreText.textContent = currentScore;
          }
        }, stepTime);

        // 2. SVG Ring Çevresini ve Rengini Güncelle
        // Çevre = 2 * PI * r = 2 * 3.14159 * 58 = ~364.4
        const maxOffset = 364.4;
        const offset = maxOffset - (healthScore / 100) * maxOffset;
        healthScoreRing.style.strokeDashoffset = offset;

        // Skora Göre Renk ve Etiket Belirleme
        let strokeColor = 'var(--color-secondary)'; // Yeşil (Harika)
        let labelText = 'Harika';
        let labelColor = 'var(--color-secondary)';

        if (healthScore < 40) {
          strokeColor = 'var(--color-danger)'; // Kırmızı (Tehlikeli)
          labelText = 'Tehlikeli';
          labelColor = 'var(--color-danger)';
        } else if (healthScore >= 40 && healthScore < 70) {
          strokeColor = 'var(--color-warning)'; // Sarı (Geliştirilebilir)
          labelText = 'Orta';
          labelColor = 'var(--color-warning)';
        }

        healthScoreRing.style.stroke = strokeColor;
        healthScoreLabel.textContent = labelText;
        healthScoreLabel.style.color = labelColor;

        // 3. Öneri Kartlarını Oluştur ve Ekle
        suggestionsListContainer.innerHTML = '';

        suggestions.forEach(item => {
          const card = document.createElement('div');
          card.className = `suggestion-item suggestion-${item.type}`;
          
          card.innerHTML = `
            <div class="suggestion-icon-wrapper">
              <i class="fa-solid ${item.icon}"></i>
            </div>
            <div class="suggestion-content">
              <h5 class="suggestion-title">${item.title}</h5>
              <p class="suggestion-message">${item.message}</p>
            </div>
          `;
          
          suggestionsListContainer.appendChild(card);
        });

      }
    } catch (error) {
      console.error('[FinTrack - Fetch Suggestions Error]', error);
    }
  }

  // ==========================================
  // HEDEFLER VE BAŞARILAR SİSTEMİ
  // ==========================================

  /**
   * Finansal Hedefleri ve Rozetleri API'den Çekip Arayüze Yansıtır
   */
  async function fetchAndRenderGoals() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${BASE_URL}/goals`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const resData = await response.json();

      if (response.ok && resData.data) {
        const { goal, progress, badges } = resData.data;

        // 1. Hedef Formunu Doldur
        if (goalSavingsInput) goalSavingsInput.value = goal.monthlySavingsTarget || '';
        if (goalInvestmentInput) goalInvestmentInput.value = goal.monthlyInvestmentTarget || '';
        if (goalSpendingInput) goalSpendingInput.value = goal.monthlySpendingLimit || '';

        // 2. İlerleme Çubuklarını (Progress Bars) Güncelle
        const pbSavings = document.getElementById('progress-bar-savings');
        const txtSavings = document.getElementById('progress-text-savings');
        if (pbSavings && txtSavings) {
          pbSavings.style.width = `${progress.savings.percentage}%`;
          txtSavings.textContent = `₺${progress.savings.current.toLocaleString('tr-TR')} / ₺${progress.savings.target.toLocaleString('tr-TR')} (${Math.round(progress.savings.percentage)}%)`;
        }

        const pbInvestment = document.getElementById('progress-bar-investment');
        const txtInvestment = document.getElementById('progress-text-investment');
        if (pbInvestment && txtInvestment) {
          pbInvestment.style.width = `${progress.investment.percentage}%`;
          txtInvestment.textContent = `₺${progress.investment.current.toLocaleString('tr-TR')} / ₺${progress.investment.target.toLocaleString('tr-TR')} (${Math.round(progress.investment.percentage)}%)`;
        }

        const pbSpending = document.getElementById('progress-bar-spending');
        const txtSpending = document.getElementById('progress-text-spending');
        if (pbSpending && txtSpending) {
          // Harcama limitini aştıysa barı kırmızı yapalım
          if (progress.spending.percentage > 100) {
            pbSpending.style.background = 'linear-gradient(90deg, #ef4444, var(--color-danger))';
            pbSpending.style.width = '100%';
          } else {
            pbSpending.style.background = 'linear-gradient(90deg, #d97706, var(--color-warning))';
            pbSpending.style.width = `${progress.spending.percentage}%`;
          }
          txtSpending.textContent = `₺${progress.spending.current.toLocaleString('tr-TR')} / ₺${progress.spending.target.toLocaleString('tr-TR')} (${Math.round(progress.spending.percentage)}%)`;
        }

        // 3. Rozetleri (Badges) Render Et
        const badgesGrid = document.getElementById('badges-grid');
        if (badgesGrid) {
          badgesGrid.innerHTML = '';
          badges.forEach(badge => {
            const badgeClass = badge.isUnlocked ? 'badge-unlocked' : 'badge-locked';
            
            const badgeHTML = `
              <div class="badge-item ${badgeClass}">
                <div class="badge-icon-box">
                  <i class="fa-solid ${badge.icon}"></i>
                </div>
                <h4 class="badge-title">${badge.title}</h4>
                <p class="badge-desc">${badge.description}</p>
              </div>
            `;
            badgesGrid.insertAdjacentHTML('beforeend', badgeHTML);
          });
        }
      }
    } catch (error) {
      console.error('[FinTrack - Fetch Goals Error]', error);
    }
  }

  // Hedef Belirleme Formu Submit
  if (goalsForm) {
    goalsForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const token = localStorage.getItem('token');
      if (!token) return;

      const monthlySavingsTarget = parseFloat(goalSavingsInput.value) || 0;
      const monthlyInvestmentTarget = parseFloat(goalInvestmentInput.value) || 0;
      const monthlySpendingLimit = parseFloat(goalSpendingInput.value) || 0;

      const btnSubmit = document.getElementById('btn-goals-submit');
      const originalText = btnSubmit.innerHTML;
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Kaydediliyor...';

      try {
        const response = await fetch(`${BASE_URL}/goals`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            monthlySavingsTarget,
            monthlyInvestmentTarget,
            monthlySpendingLimit
          })
        });

        const data = await response.json();

        if (response.ok) {
          showToast('Hedefleriniz başarıyla kaydedildi!', 'success');
          await fetchAndRenderGoals(); // Arayüzü yeniden çiz
        } else {
          showToast(data.message || 'Hedefler kaydedilemedi.', 'error');
        }
      } catch (error) {
        console.error('[FinTrack - Update Goals Error]', error);
        showToast('Bağlantı hatası! Hedefler güncellenemedi.', 'error');
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = originalText;
      }
    });
  }



  // ==========================================
  // 6. UYGULAMAYI BAŞLAT
  // ==========================================
  initializeThemeUI(); // Tema durumunu eşle
  checkActiveSession();
});
