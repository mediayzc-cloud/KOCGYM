const StatsPage = {
  stats: null,

  async loadStats() {
    try {
      this.stats = await window.api.history.stats();
    } catch {
      this.stats = { total: 0, success: 0, failed: 0, successRate: 0, todayCount: 0, byDate: {} };
    }
  },

  renderChart(byDate) {
    const entries = Object.entries(byDate).slice(-14);
    if (!entries.length) {
      return '<p style="text-align:center;color:var(--text-muted);padding:40px">Henüz veri yok</p>';
    }
    const max = Math.max(...entries.map(([, v]) => v), 1);
    return `
      <div class="bar-chart">
        ${entries
          .map(([date, count]) => {
            const height = Math.round((count / max) * 140);
            const label = date.slice(5);
            return `
              <div class="bar-item">
                <div class="bar" style="height:${height}px" title="${date}: ${count} mesaj"></div>
                <div class="bar-label">${label}</div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  },

  render() {
    const s = this.stats || { total: 0, success: 0, failed: 0, successRate: 0, todayCount: 0, byDate: {} };

    return `
      <div class="stats-grid">
        <div class="stat-card primary">
          <div class="stat-label">Toplam Gönderim</div>
          <div class="stat-value">${s.total}</div>
        </div>
        <div class="stat-card success">
          <div class="stat-label">Başarılı</div>
          <div class="stat-value">${s.success}</div>
        </div>
        <div class="stat-card danger">
          <div class="stat-label">Başarısız</div>
          <div class="stat-value">${s.failed}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">Başarı Oranı</div>
          <div class="stat-value">%${s.successRate}</div>
        </div>
        <div class="stat-card primary">
          <div class="stat-label">Bugün Gönderilen</div>
          <div class="stat-value">${s.todayCount}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">Yüklü Kişi</div>
          <div class="stat-value">${AppState.contacts.length}</div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title" style="margin-bottom:16px">Günlük Gönderim Grafiği</h3>
        <div class="chart-container">
          ${this.renderChart(s.byDate)}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title" style="margin-bottom:16px">Özet</h3>
        <div class="table-wrapper">
          <table>
            <tbody>
              <tr><td>Toplam mesaj gönderimi</td><td><strong>${s.total}</strong></td></tr>
              <tr><td>Başarılı gönderimler</td><td><strong style="color:var(--success)">${s.success}</strong></td></tr>
              <tr><td>Başarısız gönderimler</td><td><strong style="color:var(--danger)">${s.failed}</strong></td></tr>
              <tr><td>Genel başarı oranı</td><td><strong>%${s.successRate}</strong></td></tr>
              <tr><td>Bugünkü gönderimler</td><td><strong>${s.todayCount}</strong></td></tr>
              <tr><td>Yüklü kişi sayısı</td><td><strong>${AppState.contacts.length}</strong></td></tr>
              <tr><td>Seçili kişi sayısı</td><td><strong>${AppState.selectedIds.size}</strong></td></tr>
              <tr><td>Kayıtlı şablon sayısı</td><td><strong>${AppState.templates.length}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  bindEvents() {}
};
