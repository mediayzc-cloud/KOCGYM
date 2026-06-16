const SendPage = {
  isSending: false,
  lastResults: null,

  render() {
    const selected = getSelectedContacts().filter((c) => c.isValid);
    const templates = AppState.templates;

    return `
      <div class="stats-grid">
        <div class="stat-card info">
          <div class="stat-label">Seçili Kişi</div>
          <div class="stat-value">${selected.length}</div>
        </div>
        <div class="stat-card primary">
          <div class="stat-label">Şablon Sayısı</div>
          <div class="stat-value">${templates.length}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Mesaj Gönderimi</h3>
        </div>

        ${selected.length === 0 ? `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            <h3>Gönderilecek kişi seçilmedi</h3>
            <p>Ana ekrandan geçerli numaralı kişileri seçin.</p>
            <button class="btn btn-primary" onclick="App.navigate('home')" style="margin-top:16px">Ana Ekrana Git</button>
          </div>
        ` : `
          <div class="form-group">
            <label>Mesaj Şablonu Seç</label>
            <select class="form-control" id="templateSelect">
              <option value="">-- Şablon Seçin --</option>
              ${templates.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label>Mesaj İçeriği</label>
            <textarea class="form-control" id="messageContent" rows="5" placeholder="Mesajınızı yazın veya şablon seçin..."></textarea>
            <div class="placeholder-tags" id="sendPlaceholders"></div>
          </div>

          <div class="form-group">
            <label>Önizleme (İlk Kişi)</label>
            <div class="preview-box" id="messagePreview">Mesaj önizlemesi burada görünecek...</div>
          </div>

          <div id="sendProgress" style="display:none">
            <div class="progress-bar">
              <div class="progress-fill" id="progressFill"></div>
            </div>
            <div class="progress-text" id="progressText">Gönderiliyor...</div>
          </div>

          <div class="btn-group" style="margin-top:20px">
            <button class="btn btn-primary" id="btnSendBulk" ${this.isSending ? 'disabled' : ''}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              ${this.isSending ? 'Gönderiliyor...' : `${selected.length} Kişiye Gönder`}
            </button>
            <button class="btn btn-secondary" id="btnExportReport" style="display:none">
              Raporu Dışa Aktar
            </button>
          </div>

          <div id="sendResults"></div>
        `}
      </div>
    `;
  },

  updatePreview() {
    const content = document.getElementById('messageContent')?.value || '';
    const preview = document.getElementById('messagePreview');
    const selected = getSelectedContacts().filter((c) => c.isValid);
    if (preview && selected.length) {
      preview.textContent = fillTemplate(content, selected[0]);
    }
  },

  renderResults(results) {
    return `
      <div class="result-lists">
        <div class="result-list">
          <div class="result-list-header success">Başarılı (${results.success.length})</div>
          ${results.success.length === 0 ? '<div class="result-item" style="color:var(--text-muted)">Henüz başarılı gönderim yok</div>' : ''}
          ${results.success.map((c) => `<div class="result-item">${escapeHtml(c.name)} - ${escapeHtml(formatPhone(c.phone))}</div>`).join('')}
        </div>
        <div class="result-list">
          <div class="result-list-header failed">Başarısız (${results.failed.length})</div>
          ${results.failed.length === 0 ? '<div class="result-item" style="color:var(--text-muted)">Başarısız gönderim yok</div>' : ''}
          ${results.failed.map((c) => `<div class="result-item">${escapeHtml(c.name)} - ${escapeHtml(c.error || 'Bilinmeyen hata')}</div>`).join('')}
        </div>
      </div>
    `;
  },

  bindEvents() {
    renderPlaceholderTags('sendPlaceholders', 'messageContent');

    document.getElementById('templateSelect')?.addEventListener('change', (e) => {
      const template = AppState.templates.find((t) => t.id === e.target.value);
      if (template) {
        document.getElementById('messageContent').value = template.content;
        this.updatePreview();
      }
    });

    document.getElementById('messageContent')?.addEventListener('input', () => this.updatePreview());

    document.getElementById('btnSendBulk')?.addEventListener('click', async () => {
      const message = document.getElementById('messageContent')?.value?.trim();
      if (!message) {
        showToast('Lütfen mesaj içeriği girin', 'warning');
        return;
      }

      const selected = getSelectedContacts().filter((c) => c.isValid);
      if (!selected.length) {
        showToast('Geçerli numaralı kişi seçilmedi', 'warning');
        return;
      }

      if (!confirm(`${selected.length} kişiye mesaj göndermek istediğinize emin misiniz?`)) return;

      this.isSending = true;
      const progressEl = document.getElementById('sendProgress');
      const progressFill = document.getElementById('progressFill');
      const progressText = document.getElementById('progressText');
      const btnSend = document.getElementById('btnSendBulk');

      if (progressEl) progressEl.style.display = 'block';
      if (btnSend) btnSend.disabled = true;

      const removeListener = window.api.whatsapp.onProgress((progress) => {
        const pct = Math.round((progress.current / progress.total) * 100);
        if (progressFill) progressFill.style.width = `${pct}%`;
        if (progressText) {
          progressText.textContent = `Gönderiliyor: ${progress.current}/${progress.total} (Başarılı: ${progress.success}, Başarısız: ${progress.failed})`;
        }
      });

      try {
        const results = await window.api.whatsapp.sendBulk({
          contacts: selected,
          messageTemplate: message
        });

        this.lastResults = results;
        this.isSending = false;
        removeListener();

        const resultsEl = document.getElementById('sendResults');
        if (resultsEl) resultsEl.innerHTML = this.renderResults(results);

        const exportBtn = document.getElementById('btnExportReport');
        if (exportBtn) exportBtn.style.display = 'inline-flex';

        showToast(`Gönderim tamamlandı: ${results.success.length} başarılı, ${results.failed.length} başarısız`, results.failed.length ? 'warning' : 'success');
      } catch (err) {
        this.isSending = false;
        removeListener();
        showToast(err.message, 'error');
      } finally {
        if (btnSend) {
          btnSend.disabled = false;
          btnSend.textContent = `${selected.length} Kişiye Gönder`;
        }
      }
    });

    document.getElementById('btnExportReport')?.addEventListener('click', async () => {
      if (!this.lastResults) return;
      try {
        const path = await window.api.file.exportReport(this.lastResults);
        if (path) showToast('Gönderim raporu kaydedildi', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    this.updatePreview();
  }
};
