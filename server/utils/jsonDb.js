const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');

// Klasörün varlığını denetle ve yoksa oluştur
const ensureDataDirExists = () => {
  if (!fs.existsSync(DATA_DIR)) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      console.log(`[Local DB] Veri dizini oluşturuldu: ${DATA_DIR}`);
    } catch (err) {
      console.error('[Local DB] Veri dizini oluşturulurken hata:', err);
    }
  }
};

// Veri okuma
const readData = (filename) => {
  ensureDataDirExists();
  try {
    const filePath = path.join(DATA_DIR, `${filename}.json`);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify([], null, 2));
    }
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data || '[]');
  } catch (error) {
    console.error(`Veri okuma hatası (${filename}):`, error);
    return [];
  }
};

// Veri yazma
const writeData = (filename, data) => {
  ensureDataDirExists();
  try {
    const filePath = path.join(DATA_DIR, `${filename}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Veri yazma hatası (${filename}):`, error);
    return false;
  }
};

// Basit bir benzersiz ID oluşturucu (MongoDB ObjectId benzeri)
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

module.exports = {
  readData,
  writeData,
  generateId
};
