const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');

const EncryptionService = require('../services/encryption');
const LoggerService = require('../services/logger');
const SettingsService = require('../services/settings');
const HistoryService = require('../services/history');
const WhatsAppApiService = require('../services/whatsapp-api');
const excelService = require('../services/excel');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, '..', 'data');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const upload = multer({ dest: path.join(os.tmpdir(), 'wa-uploads') });

const encryptionService = new EncryptionService(DATA_DIR);
const loggerService = new LoggerService(DATA_DIR);
const settingsService = new SettingsService(DATA_DIR, encryptionService);
const historyService = new HistoryService(DATA_DIR);
const whatsappService = new WhatsAppApiService(settingsService, loggerService, historyService);

const bulkJobs = new Map();

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function maskToken(settings) {
  return {
    ...settings,
    apiToken: settings.apiToken ? '••••••••' + settings.apiToken.slice(-4) : ''
  };
}

function handleError(res, err) {
  loggerService.error(err.message);
  res.status(400).json({ error: err.message });
}

// Settings
app.get('/api/settings', (_, res) => {
  res.json(maskToken(settingsService.getAll()));
});

app.put('/api/settings', (req, res) => {
  const partial = { ...req.body };
  if (partial.apiToken && partial.apiToken.startsWith('••••')) delete partial.apiToken;
  res.json(maskToken(settingsService.update(partial)));
});

app.put('/api/settings/api', (req, res) => {
  const credentials = { ...req.body };
  if (credentials.apiToken && credentials.apiToken.startsWith('••••')) delete credentials.apiToken;
  res.json(maskToken(settingsService.saveApiCredentials(credentials)));
});

// Templates
app.get('/api/templates', (_, res) => res.json(settingsService.getTemplates()));

app.post('/api/templates', (req, res) => {
  res.json(settingsService.saveTemplate(req.body));
});

app.delete('/api/templates/:id', (req, res) => {
  settingsService.deleteTemplate(req.params.id);
  res.json({ ok: true });
});

// File upload
app.post('/api/file/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) throw new Error('Dosya seçilmedi');
    const data = excelService.readFile(req.file.path);
    fs.unlinkSync(req.file.path);
    loggerService.info('Web: dosya yüklendi', { count: data.total });
    res.json(data);
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    handleError(res, err);
  }
});

function sendDownload(res, contacts, exporter, filename) {
  const tmpPath = path.join(os.tmpdir(), `export-${Date.now()}-${filename}`);
  exporter(contacts, tmpPath);
  res.download(tmpPath, filename, () => {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  });
}

app.post('/api/file/export/excel', (req, res) => {
  sendDownload(res, req.body.contacts, excelService.exportToExcel, 'kisiler.xlsx');
});

app.post('/api/file/export/csv', (req, res) => {
  sendDownload(res, req.body.contacts, excelService.exportToCsv, 'kisiler.csv');
});

app.post('/api/file/export/report', (req, res) => {
  const tmpPath = path.join(os.tmpdir(), `report-${Date.now()}.xlsx`);
  excelService.exportReport(req.body, tmpPath);
  res.download(tmpPath, 'gonderim-raporu.xlsx', () => {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  });
});

// WhatsApp
app.post('/api/whatsapp/test', async (req, res) => {
  try {
    const result = await whatsappService.sendTestMessage(req.body.to, req.body.message);
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/whatsapp/send-bulk', (req, res) => {
  const { contacts, messageTemplate } = req.body;
  const jobId = `job-${Date.now()}`;
  bulkJobs.set(jobId, { status: 'running', progress: null, results: null });

  res.json({ jobId });

  whatsappService
    .sendBulk(contacts, messageTemplate, (progress) => {
      bulkJobs.set(jobId, { status: 'running', progress, results: null });
    })
    .then((results) => {
      bulkJobs.set(jobId, { status: 'done', progress: null, results });
      setTimeout(() => bulkJobs.delete(jobId), 300000);
    })
    .catch((err) => {
      bulkJobs.set(jobId, { status: 'error', error: err.message, results: null });
    });
});

app.get('/api/whatsapp/progress/:jobId', (req, res) => {
  const job = bulkJobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'İş bulunamadı' });
  res.json(job);
});

// History
app.get('/api/history', (req, res) => res.json(historyService.getAll(req.query)));
app.get('/api/history/stats', (_, res) => res.json(historyService.getStats()));
app.delete('/api/history', (_, res) => {
  historyService.clear();
  res.json({ ok: true });
});

// Logs
app.get('/api/logs', (req, res) => res.json(loggerService.getLogs(parseInt(req.query.limit) || 500)));
app.delete('/api/logs', (_, res) => {
  loggerService.clearLogs();
  res.json({ ok: true });
});

app.get('/app', (_, res) => {
  res.sendFile(path.join(__dirname, 'public', 'app', 'index.html'));
});

app.listen(PORT, () => {
  loggerService.info(`Web sunucusu başlatıldı: http://localhost:${PORT}`);
  console.log(`\n  WhatsApp Toplu Mesaj Gönderici`);
  console.log(`  Web sitesi:  http://localhost:${PORT}`);
  console.log(`  Uygulama:    http://localhost:${PORT}/app\n`);
});
