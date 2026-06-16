const LogsPage = {
  logs: [],

  async loadLogs() {
    try {
      this.logs = await window.api.logs.get(500);
    } catch {
      this.logs = [];
    }
  },

  render() {
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Uygulama Logları</h3>
          <button class="btn btn-danger btn-sm" id="btnClearLogs">Logları Temizle</button>
        </div>

        <div class="toolbar">
          <select class="filter-select" id="logLevelFilter">
            <option value="">Tüm Seviyeler</option>
            <option value="info">Bilgi</option>
            <option value="warn">Uyarı</option>
            <option value="error">Hata</option>
          </select>
        </div>

        <div class="log-list" id="logList">
          ${this.renderLogs()}
        </div>
      </div>
    `;
  },

  renderLogs(filter = '') {
    let logs = this.logs;
    if (filter) logs = logs.filter((l) => l.level === filter);

    if (!logs.length) {
      return '<div class="empty-state"><p>Log kaydı bulunamadı</p></div>';
    }

    return logs
      .map(
        (log) => `
        <div class="log-entry">
          <span class="log-time">${escapeHtml(log.timestamp)}</span>
          <span class="log-level ${log.level}">${log.level.toUpperCase()}</span>
          <span class="log-message">${escapeHtml(log.message)}</span>
        </div>
      `
      )
      .join('');
  },

  bindEvents() {
    document.getElementById('logLevelFilter')?.addEventListener('change', (e) => {
      const list = document.getElementById('logList');
      if (list) list.innerHTML = this.renderLogs(e.target.value);
    });

    document.getElementById('btnClearLogs')?.addEventListener('click', async () => {
      if (!confirm('Tüm logları silmek istediğinize emin misiniz?')) return;
      try {
        await window.api.logs.clear();
        this.logs = [];
        showToast('Loglar temizlendi', 'success');
        App.navigate('logs');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
};
