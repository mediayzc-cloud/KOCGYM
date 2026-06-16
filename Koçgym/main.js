const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');

const EncryptionService = require('./services/encryption');
const LoggerService = require('./services/logger');
const SettingsService = require('./services/settings');
const HistoryService = require('./services/history');
const WhatsAppApiService = require('./services/whatsapp-api');
const excelService = require('./services/excel');

let mainWindow;
let encryptionService;
let loggerService;
let settingsService;
let historyService;
let whatsappService;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'WhatsApp Toplu Mesaj Gönderici',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false,
    backgroundColor: '#0f172a'
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

function initServices() {
  const userDataPath = app.getPath('userData');
  encryptionService = new EncryptionService(userDataPath);
  loggerService = new LoggerService(userDataPath);
  settingsService = new SettingsService(userDataPath, encryptionService);
  historyService = new HistoryService(userDataPath);
  whatsappService = new WhatsAppApiService(settingsService, loggerService, historyService);
  loggerService.info('Uygulama başlatıldı');
}

function registerIpcHandlers() {
  // Settings
  ipcMain.handle('settings:get', () => {
    const settings = settingsService.getAll();
    return {
      ...settings,
      apiToken: settings.apiToken ? '••••••••' + settings.apiToken.slice(-4) : ''
    };
  });

  ipcMain.handle('settings:update', (_, partial) => {
    if (partial.apiToken && partial.apiToken.startsWith('••••')) {
      delete partial.apiToken;
    }
    const updated = settingsService.update(partial);
    loggerService.info('Ayarlar güncellendi');
    return {
      ...updated,
      apiToken: updated.apiToken ? '••••••••' + updated.apiToken.slice(-4) : ''
    };
  });

  ipcMain.handle('settings:saveApi', (_, credentials) => {
    const saved = settingsService.saveApiCredentials(credentials);
    loggerService.info('API bilgileri kaydedildi');
    return {
      ...saved,
      apiToken: saved.apiToken ? '••••••••' + saved.apiToken.slice(-4) : ''
    };
  });

  // Templates
  ipcMain.handle('templates:get', () => settingsService.getTemplates());

  ipcMain.handle('templates:save', (_, template) => {
    const saved = settingsService.saveTemplate(template);
    loggerService.info('Şablon kaydedildi', { id: saved.id, name: saved.name });
    return saved;
  });

  ipcMain.handle('templates:delete', (_, id) => {
    settingsService.deleteTemplate(id);
    loggerService.info('Şablon silindi', { id });
    return true;
  });

  // Excel / File
  ipcMain.handle('file:open', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Excel veya CSV Dosyası Seç',
      filters: [
        { name: 'Excel / CSV', extensions: ['xlsx', 'xls', 'csv'] },
        { name: 'Tüm Dosyalar', extensions: ['*'] }
      ],
      properties: ['openFile']
    });
    if (result.canceled || !result.filePaths.length) return null;
    try {
      const data = excelService.readFile(result.filePaths[0]);
      loggerService.info('Dosya yüklendi', { file: result.filePaths[0], count: data.total });
      return { ...data, filePath: result.filePaths[0] };
    } catch (err) {
      loggerService.error('Dosya okuma hatası', { error: err.message });
      throw new Error(`Dosya okunamadı: ${err.message}`);
    }
  });

  ipcMain.handle('file:exportExcel', async (_, contacts) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Excel Olarak Dışa Aktar',
      defaultPath: 'kisiler.xlsx',
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    });
    if (result.canceled) return null;
    excelService.exportToExcel(contacts, result.filePath);
    loggerService.info('Excel dışa aktarıldı', { file: result.filePath });
    return result.filePath;
  });

  ipcMain.handle('file:exportCsv', async (_, contacts) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'CSV Olarak Dışa Aktar',
      defaultPath: 'kisiler.csv',
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    });
    if (result.canceled) return null;
    excelService.exportToCsv(contacts, result.filePath);
    loggerService.info('CSV dışa aktarıldı', { file: result.filePath });
    return result.filePath;
  });

  ipcMain.handle('file:exportReport', async (_, results) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Gönderim Raporu Kaydet',
      defaultPath: 'gonderim-raporu.xlsx',
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    });
    if (result.canceled) return null;
    excelService.exportReport(results, result.filePath);
    loggerService.info('Gönderim raporu dışa aktarıldı', { file: result.filePath });
    return result.filePath;
  });

  // WhatsApp
  ipcMain.handle('whatsapp:sendTest', async (_, { to, message }) => {
    try {
      const result = await whatsappService.sendTestMessage(to, message);
      return result;
    } catch (err) {
      throw new Error(err.message);
    }
  });

  ipcMain.handle('whatsapp:sendBulk', async (event, { contacts, messageTemplate }) => {
    try {
      const results = await whatsappService.sendBulk(contacts, messageTemplate, (progress) => {
        event.sender.send('whatsapp:progress', progress);
      });
      loggerService.info('Toplu gönderim tamamlandı', {
        success: results.success.length,
        failed: results.failed.length
      });
      return results;
    } catch (err) {
      loggerService.error('Toplu gönderim hatası', { error: err.message });
      throw new Error(err.message);
    }
  });

  // History
  ipcMain.handle('history:get', (_, filters) => historyService.getAll(filters || {}));
  ipcMain.handle('history:stats', () => historyService.getStats());
  ipcMain.handle('history:clear', () => {
    historyService.clear();
    loggerService.info('Geçmiş temizlendi');
    return true;
  });

  // Logs
  ipcMain.handle('logs:get', (_, limit) => loggerService.getLogs(limit));
  ipcMain.handle('logs:clear', () => {
    loggerService.clearLogs();
    return true;
  });
}

app.whenReady().then(() => {
  initServices();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
