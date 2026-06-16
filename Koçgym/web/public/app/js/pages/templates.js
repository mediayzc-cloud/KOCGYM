const TemplatesPage = {
  render() {
    const templates = AppState.templates;

    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Mesaj Şablonları</h3>
          <button class="btn btn-primary" id="btnNewTemplate">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Yeni Şablon
          </button>
        </div>

        ${templates.length === 0 ? `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <h3>Henüz şablon yok</h3>
            <p>Yeni bir mesaj şablonu oluşturarak başlayın.</p>
          </div>
        ` : `
          <div class="template-list" id="templateList">
            ${templates.map((t) => this.renderItem(t)).join('')}
          </div>
        `}
      </div>

      <div class="card">
        <h3 class="card-title" style="margin-bottom:12px">Kullanılabilir Yer Tutucular</h3>
        <div class="placeholder-tags">
          ${getPlaceholders().map((p) => `<span class="placeholder-tag">${p.key} - ${p.label}</span>`).join('')}
        </div>
        <p class="form-hint" style="margin-top:12px">Bu yer tutucular mesaj gönderilirken kişi bilgileriyle otomatik doldurulur.</p>
      </div>
    `;
  },

  renderItem(template) {
    return `
      <div class="template-item" data-id="${template.id}">
        <div class="template-item-content">
          <h4>${escapeHtml(template.name)}</h4>
          <p>${escapeHtml(template.content)}</p>
        </div>
        <div class="template-item-actions">
          <button class="btn btn-secondary btn-sm btn-edit" data-id="${template.id}">Düzenle</button>
          <button class="btn btn-danger btn-sm btn-delete" data-id="${template.id}">Sil</button>
        </div>
      </div>
    `;
  },

  showEditor(template = null) {
    const isEdit = !!template;
    showModal(
      isEdit ? 'Şablon Düzenle' : 'Yeni Şablon',
      `
        <div class="form-group">
          <label>Şablon Adı</label>
          <input type="text" class="form-control" id="tplName" value="${template ? escapeHtml(template.name) : ''}" placeholder="Örn: Kampanya Daveti">
        </div>
        <div class="form-group">
          <label>Mesaj İçeriği</label>
          <textarea class="form-control" id="tplContent" rows="5" placeholder="Merhaba {AdSoyad}, ...">${template ? escapeHtml(template.content) : ''}</textarea>
          <div class="placeholder-tags" id="tplPlaceholders"></div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="closeModal()">İptal</button>
        <button class="btn btn-primary" id="btnSaveTemplate">Kaydet</button>
      `
    );

    renderPlaceholderTags('tplPlaceholders', 'tplContent');

    document.getElementById('btnSaveTemplate').addEventListener('click', async () => {
      const name = document.getElementById('tplName').value.trim();
      const content = document.getElementById('tplContent').value.trim();

      if (!name || !content) {
        showToast('Ad ve içerik zorunludur', 'warning');
        return;
      }

      try {
        const saved = await window.api.templates.save({
          id: template?.id || `tpl-${Date.now()}`,
          name,
          content
        });

        if (isEdit) {
          const idx = AppState.templates.findIndex((t) => t.id === saved.id);
          if (idx >= 0) AppState.templates[idx] = saved;
        } else {
          AppState.templates.push(saved);
        }

        closeModal();
        showToast('Şablon kaydedildi', 'success');
        App.navigate('templates');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  },

  bindEvents() {
    document.getElementById('btnNewTemplate')?.addEventListener('click', () => this.showEditor());

    document.getElementById('templateList')?.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.btn-edit');
      const deleteBtn = e.target.closest('.btn-delete');

      if (editBtn) {
        const template = AppState.templates.find((t) => t.id === editBtn.dataset.id);
        if (template) this.showEditor(template);
      }

      if (deleteBtn) {
        const id = deleteBtn.dataset.id;
        if (!confirm('Bu şablonu silmek istediğinize emin misiniz?')) return;
        try {
          await window.api.templates.delete(id);
          AppState.templates = AppState.templates.filter((t) => t.id !== id);
          showToast('Şablon silindi', 'success');
          App.navigate('templates');
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    });
  }
};
