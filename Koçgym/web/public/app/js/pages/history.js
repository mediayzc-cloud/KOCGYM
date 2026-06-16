const HistoryPage = {
  history: [],
  filters: { search: '', status: '' },

  async loadHistory() {
    try {
      this.history = await window.api.history.get(this.filters);
    } catch {
      this.history = [];
    }
  },

  render() {
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Gönderim Geçmişi</h3>
          <button class="btn btn-danger btn-sm" id="btnClearHistory">Geçmişi Temizle</button>
        </div>

        <div class="toolbar">
          <div class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="historySearch" placeholder="Alıcı veya mesaj ara..." value="${escapeHtml(this.filters.search)}">
          </div>
          <select class="filter-select" id="historyStatusFilter">
            <option value="">Tüm Durumlar</option>
            <option value="success" ${this.filters.status === 'success' ? 'selected' : ''}>Başarılı</option>
            <option value="failed" ${this.filters.status === 'failed' ? 'selected' : ''}>Başarısız</option>
          </select>
          <input type="date" class="form-control" style="width:auto" id="historyDateFrom" placeholder="Başlangıç">
          <input type="date" class="form-control" style="width:auto" id="historyDateTo" placeholder="Bitiş">
        </div>

        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Saat</th>
                <th>Alıcı</th>
                <th>Ad Soyad</th>
                <th>Mesaj</th>
                <th>Durum</th>
              </tr>
            </thead>
            <tbody id="historyTableBody">
              ${this.renderRows()}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderRows() {
    if (!this.history.length) {
      return '<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-muted)">Geçmiş kayıt bulunamadı</td></tr>';
    }
    return this.history
      .map(
        (h) => `
        <tr>
          <td>${escapeHtml(h.date)}</td>
          <td>${escapeHtml(h.time)}</td>
          <td>${escapeHtml(formatPhone(h.recipient))}</td>
          <td>${escapeHtml(h.recipientName)}</td>
          <td style="max-width:250px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHtml(h.message)}">${escapeHtml(h.message)}</td>
          <td>
            <span class="badge ${h.status === 'success' ? 'badge-success' : 'badge-danger'}">
              ${h.status === 'success' ? 'Başarılı' : 'Başarısız'}
            </span>
            ${h.error ? `<br><small style="color:var(--danger)">${escapeHtml(h.error)}</small>` : ''}
          </td>
        </tr>
      `
      )
      .join('');
  },

  async applyFilters() {
    this.filters.search = document.getElementById('historySearch')?.value || '';
    this.filters.status = document.getElementById('historyStatusFilter')?.value || '';
    this.filters.dateFrom = document.getElementById('historyDateFrom')?.value || '';
    this.filters.dateTo = document.getElementById('historyDateTo')?.value || '';
    await this.loadHistory();
    const tbody = document.getElementById('historyTableBody');
    if (tbody) tbody.innerHTML = this.renderRows();
  },

  bindEvents() {
    document.getElementById('historySearch')?.addEventListener('input', debounce(() => this.applyFilters(), 400));
    document.getElementById('historyStatusFilter')?.addEventListener('change', () => this.applyFilters());
    document.getElementById('historyDateFrom')?.addEventListener('change', () => this.applyFilters());
    document.getElementById('historyDateTo')?.addEventListener('change', () => this.applyFilters());

    document.getElementById('btnClearHistory')?.addEventListener('click', async () => {
      if (!confirm('Tüm geçmişi silmek istediğinize emin misiniz?')) return;
      try {
        await window.api.history.clear();
        this.history = [];
        showToast('Geçmiş temizlendi', 'success');
        App.navigate('history');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
};
