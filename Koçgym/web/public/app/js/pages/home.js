const HomePage = {
  render() {
    const selectedCount = AppState.selectedIds.size;
    const validSelected = getSelectedContacts().filter((c) => c.isValid).length;

    return `
      <div class="stats-grid">
        <div class="stat-card primary">
          <div class="stat-label">Toplam Kişi</div>
          <div class="stat-value">${AppState.contacts.length}</div>
        </div>
        <div class="stat-card success">
          <div class="stat-label">Geçerli Numara</div>
          <div class="stat-value">${AppState.contacts.filter((c) => c.isValid).length}</div>
        </div>
        <div class="stat-card danger">
          <div class="stat-label">Hatalı Numara</div>
          <div class="stat-value">${AppState.contacts.filter((c) => !c.isValid).length}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">Seçili Kişi</div>
          <div class="stat-value">${selectedCount}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Kişi Listesi</h3>
          <div class="btn-group">
            <input type="file" id="fileUploadInput" accept=".xlsx,.xls,.csv" hidden>
            <button class="btn btn-primary" id="btnUpload">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              Excel / CSV Yükle
            </button>
            <button class="btn btn-secondary" id="btnExportExcel" ${AppState.contacts.length ? '' : 'disabled'}>
              Excel Dışa Aktar
            </button>
            <button class="btn btn-secondary" id="btnExportCsv" ${AppState.contacts.length ? '' : 'disabled'}>
              CSV Dışa Aktar
            </button>
          </div>
        </div>

        ${AppState.contacts.length === 0 ? `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <h3>Henüz veri yüklenmedi</h3>
            <p>Excel (.xlsx, .xls) veya CSV dosyası yükleyerek başlayın.</p>
          </div>
        ` : `
          <div class="toolbar">
            <div class="search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input type="text" id="searchInput" placeholder="Ad, telefon veya şehir ara...">
            </div>
            <select class="filter-select" id="filterSelect">
              <option value="all">Tümü</option>
              <option value="valid">Geçerli Numaralar</option>
              <option value="invalid">Hatalı Numaralar</option>
              <option value="selected">Seçili Olanlar</option>
            </select>
            <label class="checkbox-wrapper">
              <input type="checkbox" id="selectAll">
              <span>Tümünü Seç</span>
            </label>
            <button class="btn btn-secondary btn-sm" id="btnSelectValid">Geçerli Olanları Seç</button>
          </div>
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style="width:40px"></th>
                  <th>Ad Soyad</th>
                  <th>Telefon</th>
                  <th>Şehir</th>
                  <th>Not</th>
                  <th>Durum</th>
                </tr>
              </thead>
              <tbody id="contactsTableBody">
                ${this.renderRows(AppState.contacts)}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  },

  renderRows(contacts) {
    if (!contacts.length) {
      return '<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-muted)">Sonuç bulunamadı</td></tr>';
    }
    return contacts
      .map(
        (c) => `
        <tr class="${!c.isValid ? 'invalid' : ''} ${AppState.selectedIds.has(c.id) ? 'selected' : ''}" data-id="${c.id}">
          <td>
            <input type="checkbox" class="row-checkbox" data-id="${c.id}" ${AppState.selectedIds.has(c.id) ? 'checked' : ''}>
          </td>
          <td>${escapeHtml(c.name)}</td>
          <td>${escapeHtml(formatPhone(c.phone))}</td>
          <td>${escapeHtml(c.city)}</td>
          <td>${escapeHtml(c.note)}</td>
          <td>
            <span class="badge ${c.isValid ? 'badge-success' : 'badge-danger'}">
              ${c.isValid ? 'Geçerli' : 'Hatalı'}
            </span>
          </td>
        </tr>
      `
      )
      .join('');
  },

  filterContacts() {
    const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const filter = document.getElementById('filterSelect')?.value || 'all';

    let filtered = [...AppState.contacts];

    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.phone.includes(search) ||
          c.city.toLowerCase().includes(search) ||
          c.note.toLowerCase().includes(search)
      );
    }

    if (filter === 'valid') filtered = filtered.filter((c) => c.isValid);
    if (filter === 'invalid') filtered = filtered.filter((c) => !c.isValid);
    if (filter === 'selected') filtered = filtered.filter((c) => AppState.selectedIds.has(c.id));

    const tbody = document.getElementById('contactsTableBody');
    if (tbody) tbody.innerHTML = this.renderRows(filtered);

    this.updateSelectAllState(filtered);
  },

  updateSelectAllState(visibleContacts) {
    const selectAll = document.getElementById('selectAll');
    if (!selectAll || !visibleContacts) return;
    const allSelected = visibleContacts.length > 0 && visibleContacts.every((c) => AppState.selectedIds.has(c.id));
    selectAll.checked = allSelected;
    selectAll.indeterminate = !allSelected && visibleContacts.some((c) => AppState.selectedIds.has(c.id));
  },

  bindEvents() {
    document.getElementById('btnUpload')?.addEventListener('click', () => {
      const input = document.getElementById('fileUploadInput');
      if (input) input.click();
    });

    document.getElementById('fileUploadInput')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const data = await window.api.file.upload(file);
        AppState.contacts = data.contacts;
        AppState.selectedIds.clear();
        data.contacts.filter((c) => c.isValid).forEach((c) => AppState.selectedIds.add(c.id));
        showToast(`${data.total} kişi yüklendi (${data.valid} geçerli, ${data.invalid} hatalı)`, 'success');
        App.navigate('home');
      } catch (err) {
        showToast(err.message, 'error');
      }
      e.target.value = '';
    });

    document.getElementById('btnExportExcel')?.addEventListener('click', async () => {
      try {
        const path = await window.api.file.exportExcel(AppState.contacts);
        if (path) showToast('Excel dosyası kaydedildi', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('btnExportCsv')?.addEventListener('click', async () => {
      try {
        const path = await window.api.file.exportCsv(AppState.contacts);
        if (path) showToast('CSV dosyası kaydedildi', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', debounce(() => this.filterContacts(), 300));
    }

    document.getElementById('filterSelect')?.addEventListener('change', () => this.filterContacts());

    document.getElementById('selectAll')?.addEventListener('change', (e) => {
      const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
      const filter = document.getElementById('filterSelect')?.value || 'all';
      let visible = [...AppState.contacts];
      if (search) {
        visible = visible.filter(
          (c) =>
            c.name.toLowerCase().includes(search) ||
            c.phone.includes(search) ||
            c.city.toLowerCase().includes(search)
        );
      }
      if (filter === 'valid') visible = visible.filter((c) => c.isValid);
      if (filter === 'invalid') visible = visible.filter((c) => !c.isValid);
      if (filter === 'selected') visible = visible.filter((c) => AppState.selectedIds.has(c.id));

      visible.forEach((c) => {
        if (e.target.checked) AppState.selectedIds.add(c.id);
        else AppState.selectedIds.delete(c.id);
      });
      this.filterContacts();
    });

    document.getElementById('btnSelectValid')?.addEventListener('click', () => {
      AppState.contacts.filter((c) => c.isValid).forEach((c) => AppState.selectedIds.add(c.id));
      this.filterContacts();
      showToast('Geçerli numaralar seçildi', 'success');
    });

    document.getElementById('contactsTableBody')?.addEventListener('change', (e) => {
      if (e.target.classList.contains('row-checkbox')) {
        const id = e.target.dataset.id;
        if (e.target.checked) AppState.selectedIds.add(id);
        else AppState.selectedIds.delete(id);
        this.filterContacts();
      }
    });
  }
};
