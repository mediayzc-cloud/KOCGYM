const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (partial) => ipcRenderer.invoke('settings:update', partial),
    saveApi: (credentials) => ipcRenderer.invoke('settings:saveApi', credentials)
  },
  templates: {
    get: () => ipcRenderer.invoke('templates:get'),
    save: (template) => ipcRenderer.invoke('templates:save', template),
    delete: (id) => ipcRenderer.invoke('templates:delete', id)
  },
  file: {
    open: () => ipcRenderer.invoke('file:open'),
    exportExcel: (contacts) => ipcRenderer.invoke('file:exportExcel', contacts),
    exportCsv: (contacts) => ipcRenderer.invoke('file:exportCsv', contacts),
    exportReport: (results) => ipcRenderer.invoke('file:exportReport', results)
  },
  whatsapp: {
    sendTest: (data) => ipcRenderer.invoke('whatsapp:sendTest', data),
    sendBulk: (data) => ipcRenderer.invoke('whatsapp:sendBulk', data),
    onProgress: (callback) => {
      const handler = (_, progress) => callback(progress);
      ipcRenderer.on('whatsapp:progress', handler);
      return () => ipcRenderer.removeListener('whatsapp:progress', handler);
    }
  },
  history: {
    get: (filters) => ipcRenderer.invoke('history:get', filters),
    stats: () => ipcRenderer.invoke('history:stats'),
    clear: () => ipcRenderer.invoke('history:clear')
  },
  logs: {
    get: (limit) => ipcRenderer.invoke('logs:get', limit),
    clear: () => ipcRenderer.invoke('logs:clear')
  }
});
