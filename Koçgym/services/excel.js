const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const COLUMN_MAP = {
  'ad soyad': 'name',
  'adsoyad': 'name',
  'ad': 'name',
  'isim': 'name',
  'name': 'name',
  'telefon': 'phone',
  'phone': 'phone',
  'tel': 'phone',
  'gsm': 'phone',
  'numara': 'phone',
  'şehir': 'city',
  'sehir': 'city',
  'city': 'city',
  'il': 'city',
  'not': 'note',
  'note': 'note',
  'açıklama': 'note',
  'aciklama': 'note'
};

function cleanPhone(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[\s\-\(\)\+\.]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '90' + cleaned.slice(1);
  } else if (!cleaned.startsWith('90') && cleaned.length === 10) {
    cleaned = '90' + cleaned;
  }
  return cleaned.replace(/\D/g, '');
}

function isValidPhone(phone) {
  const cleaned = cleanPhone(phone);
  return /^90[5][0-9]{9}$/.test(cleaned) || /^[1-9][0-9]{7,14}$/.test(cleaned);
}

function normalizeHeader(header) {
  return String(header || '')
    .trim()
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

function mapRow(row, headers) {
  const mapped = { name: '', phone: '', city: '', note: '', raw: row };
  headers.forEach((header, index) => {
    const key = COLUMN_MAP[normalizeHeader(header)];
    if (key && row[index] !== undefined) {
      mapped[key] = String(row[index] || '').trim();
    }
  });
  mapped.phone = cleanPhone(mapped.phone);
  mapped.isValid = isValidPhone(mapped.phone);
  mapped.id = `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return mapped;
}

function readFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  let workbook;

  if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf8');
    workbook = XLSX.read(content, { type: 'string' });
  } else {
    workbook = XLSX.readFile(filePath);
  }

  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  if (data.length < 2) {
    throw new Error('Dosyada yeterli veri bulunamadı. En az bir başlık satırı ve bir veri satırı gerekli.');
  }

  const headers = data[0];
  const rows = data.slice(1).filter((row) => row.some((cell) => String(cell).trim()));
  const contacts = rows.map((row) => mapRow(row, headers));

  return {
    headers,
    contacts,
    total: contacts.length,
    valid: contacts.filter((c) => c.isValid).length,
    invalid: contacts.filter((c) => !c.isValid).length
  };
}

function exportToExcel(contacts, outputPath) {
  const rows = [
    ['Ad Soyad', 'Telefon', 'Şehir', 'Not', 'Durum'],
    ...contacts.map((c) => [
      c.name,
      c.phone,
      c.city,
      c.note,
      c.isValid ? 'Geçerli' : 'Hatalı'
    ])
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Kişiler');
  XLSX.writeFile(wb, outputPath);
  return outputPath;
}

function exportToCsv(contacts, outputPath) {
  const rows = [
    ['Ad Soyad', 'Telefon', 'Şehir', 'Not', 'Durum'],
    ...contacts.map((c) => [
      c.name,
      c.phone,
      c.city,
      c.note,
      c.isValid ? 'Geçerli' : 'Hatalı'
    ])
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  fs.writeFileSync(outputPath, '\uFEFF' + csv, 'utf8');
  return outputPath;
}

function exportReport(results, outputPath) {
  const rows = [
    ['Ad Soyad', 'Telefon', 'Şehir', 'Durum', 'Hata'],
    ...results.success.map((c) => [c.name, c.phone, c.city, 'Başarılı', '']),
    ...results.failed.map((c) => [c.name, c.phone, c.city, 'Başarısız', c.error || ''])
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Gönderim Raporu');
  XLSX.writeFile(wb, outputPath);
  return outputPath;
}

module.exports = {
  readFile,
  cleanPhone,
  isValidPhone,
  exportToExcel,
  exportToCsv,
  exportReport
};
