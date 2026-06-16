const API = '/api';

async function request(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Bir hata oluştu');
  return data;
}

async function downloadPost(path, body, filename) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Dışa aktarma başarısız');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return filename;
}

window.api = {
  settings: {
    get: () => request('/settings'),
    update: (partial) => request('/settings', { method: 'PUT', body: JSON.stringify(partial) }),
    saveApi: (credentials) => request('/settings/api', { method: 'PUT', body: JSON.stringify(credentials) })
  },
  templates: {
    get: () => request('/templates'),
    save: (template) => request('/templates', { method: 'POST', body: JSON.stringify(template) }),
    delete: (id) => request('/templates/' + id, { method: 'DELETE' })
  },
  file: {
    upload: async (file) => {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(API + '/file/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Dosya yüklenemedi');
      return data;
    },
    exportExcel: (contacts) => downloadPost('/file/export/excel', { contacts }, 'kisiler.xlsx'),
    exportCsv: (contacts) => downloadPost('/file/export/csv', { contacts }, 'kisiler.csv'),
    exportReport: (results) => downloadPost('/file/export/report', results, 'gonderim-raporu.xlsx')
  },
  whatsapp: {
    sendTest: (data) => request('/whatsapp/test', { method: 'POST', body: JSON.stringify(data) }),
    sendBulk: async (data) => {
      const { jobId } = await request('/whatsapp/send-bulk', {
        method: 'POST',
        body: JSON.stringify(data)
      });

      return new Promise((resolve, reject) => {
        const poll = setInterval(async () => {
          try {
            const job = await request('/whatsapp/progress/' + jobId);
            if (job.status === 'running' && job.progress && window._bulkProgressCb) {
              window._bulkProgressCb(job.progress);
            }
            if (job.status === 'done') {
              clearInterval(poll);
              resolve(job.results);
            }
            if (job.status === 'error') {
              clearInterval(poll);
              reject(new Error(job.error || 'Gönderim hatası'));
            }
          } catch (err) {
            clearInterval(poll);
            reject(err);
          }
        }, 800);
      });
    },
    onProgress: (callback) => {
      window._bulkProgressCb = callback;
      return () => { window._bulkProgressCb = null; };
    }
  },
  history: {
    get: (filters) => {
      const params = new URLSearchParams(filters || {}).toString();
      return request('/history' + (params ? '?' + params : ''));
    },
    stats: () => request('/history/stats'),
    clear: () => request('/history', { method: 'DELETE' })
  },
  logs: {
    get: (limit) => request('/logs?limit=' + (limit || 500)),
    clear: () => request('/logs', { method: 'DELETE' })
  }
};
