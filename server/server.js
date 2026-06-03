const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

// Çevre değişkenlerini yükle (.env)
dotenv.config();

// Express uygulamasını başlat
const app = express();

// Middleware'ler
app.use(cors());
app.use(express.json()); // JSON gövdelerini ayrıştırır

// Statik Dosyaları Sunma (Frontend Klasörü)
app.use(express.static(path.join(__dirname, '../client')));

// Ekstra Statik Klasör (Genel kaynaklar için public klasörü)
app.use('/public', express.static(path.join(__dirname, '../public')));

// Kullanıcı Yetkilendirme Rotaları (Auth API)
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// Gelir/Gider İşlem Rotaları (Transaction API)
const transactionRoutes = require('./routes/transactionRoutes');
app.use('/api/transactions', transactionRoutes);

// Yatırım İşlem Rotaları (Investment API)
const investmentRoutes = require('./routes/investmentRoutes');
app.use('/api/investments', investmentRoutes);

// Hisse Senedi Fiyat Rotaları (Stock Prices API)
const stockRoutes = require('./routes/stockRoutes');
app.use('/api/stocks', stockRoutes);

// Bütçe Hedefleri ve Başarı Rotaları (Goal API)
const goalRoutes = require('./routes/goalRoutes');
app.use('/api/goals', goalRoutes);


// Temel API Test Yönlendirmesi (Health Check)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'FinTrack API sunucusu sorunsuz çalışıyor!',
    database: 'Local JSON',
    timestamp: new Date()
  });
});

// Geri Kalan Tüm İstekleri Frontend'e Yönlendir (Single Page App desteği)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Port Tanımlama ve Dinleme
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Server] Express sunucusu http://localhost:${PORT} adresinde aktif.`);
});
