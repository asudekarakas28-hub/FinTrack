const FALLBACK_STOCKS = {
  'ASELS': { price: 142.00, change: 1.25, name: 'Aselsan', desc: 'Savunma Sanayii Teknolojileri', reason: 'Güçlü savunma siparişleri & ihracat potansiyeli' },
  'THYAO': { price: 318.00, change: -0.45, name: 'Türk Hava Yolları', desc: 'Havacılık ve Ulaşım Sektörü', reason: 'Küresel genişleme & güçlü yolcu trafiği' },
  'GARAN': { price: 30.00, change: 0.85, name: 'Garanti BBVA', desc: 'Bankacılık ve Finans Sektörü', reason: 'Güçlü özsermaye & kârlılık oranları' },
  'TUPRS': { price: 164.50, change: 2.10, name: 'Tüpraş', desc: 'Petrol Rafinerisi ve Enerji', reason: 'Yüksek rafineri marjları & yeşil dönüşüm' },
  'AKBNK': { price: 52.50, change: -1.15, name: 'Akbank', desc: 'Bankacılık ve Finans Sektörü', reason: 'Dijital liderlik & güçlü net kâr büyümesi' },
  'EREGL': { price: 48.20, change: 0.00, name: 'Erdemir', desc: 'Demir ve Çelik Sanayii', reason: 'Çelik talebinde toparlanma & yüksek temettü geçmişi' },
  'BIMAS': { price: 485.00, change: 1.55, name: 'BİM', desc: 'Organize Gıda Perakendeciliği', reason: 'Enflasyona karşı korumalı defansif yapı' },
  'KCHOL': { price: 210.00, change: 0.95, name: 'Koç Holding', desc: 'Çok Sektörlü Holding', reason: 'Geniş iştirak portföyü & döviz cinsi gelirler' },
  'SASA': { price: 43.50, change: -2.30, name: 'Sasa Polyester', desc: 'Kimya ve Polyester Üretimi', reason: 'Stratejik yatırımlar & yerli üretim avantajları' }
};

// Önbellek Belleği (In-Memory Cache)
const stockCache = {
  data: null,
  lastUpdated: null
};

// Önbellek Ömrü (10 Dakika = 600,000 ms)
const CACHE_TTL = 10 * 60 * 1000;

/**
 * Belirli bir milisaniyede zaman aşımına uğrayan fetch yardımcı fonksiyonu
 */
const fetchWithTimeout = async (url, options = {}, timeoutMs = 4000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        ...options.headers
      }
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
};

/**
 * @desc    Tüm Önerilen BIST Hisselerinin Güncel Fiyatlarını ve Değişim Oranlarını Çek (Dahili Yardımcı)
 */
const fetchStockPricesInternal = async () => {
  const now = Date.now();

  // Önbellek kontrolü (Cache Check)
  if (stockCache.data && stockCache.lastUpdated && (now - stockCache.lastUpdated < CACHE_TTL)) {
    console.log('[Stock API Internal] Fiyatlar önbellekten (cache) servis ediliyor.');
    return stockCache.data;
  }

  console.log('[Stock API Internal] Fiyatlar internet üzerinden güncelleniyor...');
  const tickers = Object.keys(FALLBACK_STOCKS);

  try {
    // Tüm hisseleri paralel olarak çek (Promise.all)
    const fetchPromises = tickers.map(async (ticker) => {
      const fallback = FALLBACK_STOCKS[ticker];
      try {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}.IS`;
        const response = await fetchWithTimeout(url, {}, 4000);
        
        if (!response.ok) {
          throw new Error(`HTTP Hata: ${response.status}`);
        }
        
        const json = await response.json();
        const meta = json.chart?.result?.[0]?.meta;
        
        if (!meta) {
          throw new Error('Geçersiz Yahoo Finance veri yapısı.');
        }

        const currentPrice = Number(meta.regularMarketPrice);
        const prevClose = Number(meta.chartPreviousClose);
        
        if (isNaN(currentPrice)) {
          throw new Error('Fiyat verisi sayı değil.');
        }

        // Günlük değişim yüzdesini hesapla
        let changePercentage = 0;
        if (prevClose && !isNaN(prevClose) && prevClose > 0) {
          changePercentage = ((currentPrice - prevClose) / prevClose) * 100;
        }

        return {
          code: ticker,
          company: fallback.name,
          price: Number(currentPrice.toFixed(2)),
          change: Number(changePercentage.toFixed(2)),
          desc: fallback.desc,
          reason: fallback.reason
        };

      } catch (err) {
        console.warn(`[Stock API Internal] ${ticker} fiyatı çekilemedi, fallback kullanılıyor:`, err.message);
        return {
          code: ticker,
          company: fallback.name,
          price: fallback.price,
          change: fallback.change,
          desc: fallback.desc,
          reason: fallback.reason,
          fallback: true
        };
      }
    });

    const results = await Promise.all(fetchPromises);

    // Sonuçları önbelleğe kaydet
    stockCache.data = results;
    stockCache.lastUpdated = now;
    return results;

  } catch (error) {
    console.error('[Stock API Internal] Fiyatlar çekilirken genel hata:', error.message);
    
    // Genel bir hata durumunda tüm listeyi komple fallback olarak dön
    const fallbackResults = tickers.map(ticker => {
      const fallback = FALLBACK_STOCKS[ticker];
      return {
        code: ticker,
        company: fallback.name,
        price: fallback.price,
        change: fallback.change,
        desc: fallback.desc,
        reason: fallback.reason,
        fallback: true
      };
    });

    return fallbackResults;
  }
};

/**
 * @desc    Tüm Önerilen BIST Hisselerinin Güncel Fiyatlarını ve Değişim Oranlarını Çek (Express Handler)
 * @route   GET /api/stocks/prices
 * @access  Private (Korumalı)
 */
const getStockPrices = async (req, res) => {
  try {
    const results = await fetchStockPricesInternal();
    return res.status(200).json({
      status: 'success',
      source: stockCache.lastUpdated === Date.now() ? 'api' : 'cache',
      timestamp: stockCache.lastUpdated,
      stocks: results
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Hisse senedi fiyatları listelenirken hata oluştu.'
    });
  }
};

// Önbellek Belleği (Canlı Kurlar)
const marketCache = {
  data: null,
  lastUpdated: null
};

const FALLBACK_MARKET = {
  USD: { price: 39.00, change: 0.05 },
  EUR: { price: 44.00, change: -0.12 },
  GOLD: { price: 4352.00, change: 0.45 }
};

/**
 * @desc    Gram Altın, Dolar ve Euro Canlı Kurlarını Çek (Dahili Yardımcı)
 */
const fetchMarketRatesInternal = async () => {
  const now = Date.now();

  // Önbellek kontrolü
  if (marketCache.data && marketCache.lastUpdated && (now - marketCache.lastUpdated < CACHE_TTL)) {
    console.log('[Market API Internal] Kurlar önbellekten (cache) servis ediliyor.');
    return marketCache.data;
  }

  console.log('[Market API Internal] Canlı kurlar internet üzerinden güncelleniyor...');

  try {
    // USD/TRY, EUR/TRY ve Ons Altın (GC=F) sembollerini paralel olarak Yahoo Finance'ten çek
    const tickers = ['USDTRY=X', 'EURTRY=X', 'GC=F'];
    const fetchPromises = tickers.map(async (ticker) => {
      try {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}`;
        const response = await fetchWithTimeout(url, {}, 4000);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const json = await response.json();
        const meta = json.chart?.result?.[0]?.meta;
        if (!meta) throw new Error('Geçersiz veri yapısı.');

        return {
          symbol: ticker,
          price: Number(meta.regularMarketPrice),
          prevClose: Number(meta.chartPreviousClose)
        };
      } catch (err) {
        console.warn(`[Market API Internal] ${ticker} kuru alınamadı, yerel değer kullanılacak:`, err.message);
        return {
          symbol: ticker,
          price: null,
          prevClose: null
        };
      }
    });

    const [usdRes, eurRes, goldRes] = await Promise.all(fetchPromises);

    // Kurları çözümle ve yedekleri yönet
    const usdPrice = usdRes.price || FALLBACK_MARKET.USD.price;
    const usdPrevClose = usdRes.prevClose || (usdPrice / (1 + FALLBACK_MARKET.USD.change / 100));

    const eurPrice = eurRes.price || FALLBACK_MARKET.EUR.price;
    const eurPrevClose = eurRes.prevClose || (eurPrice / (1 + FALLBACK_MARKET.EUR.change / 100));

    // Ons Altın spot fiyatı (GC=F)
    const goldOuncePrice = goldRes.price || 2350.00; // Ons Altın standart $2350 spot varsayımı
    const goldOuncePrevClose = goldRes.prevClose || 2340.00;

    // Gram Altın Dönüşüm Formülü: (Ons Fiyatı / 31.1034768) * USDTRY
    const OUNCE_TO_GRAM = 31.1034768;
    const currentGoldGram = (goldOuncePrice / OUNCE_TO_GRAM) * usdPrice;
    const prevGoldGram = (goldOuncePrevClose / OUNCE_TO_GRAM) * usdPrevClose;

    // Değişim oranlarını hesapla
    const usdChange = ((usdPrice - usdPrevClose) / usdPrevClose) * 100;
    const eurChange = ((eurPrice - eurPrevClose) / eurPrevClose) * 100;
    const goldChange = ((currentGoldGram - prevGoldGram) / prevGoldGram) * 100;

    const rates = {
      USD: {
        price: Number(usdPrice.toFixed(4)),
        change: Number(usdChange.toFixed(2))
      },
      EUR: {
        price: Number(eurPrice.toFixed(4)),
        change: Number(eurChange.toFixed(2))
      },
      GOLD: {
        price: Number(currentGoldGram.toFixed(2)),
        change: Number(goldChange.toFixed(2))
      }
    };

    // Önbelleğe kaydet
    marketCache.data = rates;
    marketCache.lastUpdated = now;
    return rates;

  } catch (error) {
    console.error('[Market API Internal] Kurlar çekilirken genel hata:', error.message);
    
    // Komple fallback dön
    return FALLBACK_MARKET;
  }
};

/**
 * @desc    Gram Altın, Dolar ve Euro Canlı Kurlarını Çek (Express Handler)
 * @route   GET /api/stocks/market
 * @access  Private (Korumalı)
 */
const getMarketRates = async (req, res) => {
  try {
    const rates = await fetchMarketRatesInternal();
    return res.status(200).json({
      status: 'success',
      source: marketCache.lastUpdated === Date.now() ? 'api' : 'cache',
      timestamp: marketCache.lastUpdated,
      rates
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Canlı piyasa kurları listelenirken hata oluştu.'
    });
  }
};

module.exports = {
  getStockPrices,
  getMarketRates,
  stockCache,
  marketCache,
  fetchStockPricesInternal,
  fetchMarketRatesInternal
};

