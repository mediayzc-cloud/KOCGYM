const SettingsPage = {
  render() {
    const s = AppState.settings;

    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">WhatsApp Business API Ayarları</h3>
        </div>

        <form id="apiSettingsForm">
          <div class="form-group">
            <label>API Token (Access Token)</label>
            <input type="password" class="form-control" id="apiToken" placeholder="Meta Developer API Token" value="${escapeHtml(s.apiToken || '')}">
            <p class="form-hint">Token şifreli olarak saklanır. Mevcut token korunur; değiştirmek için yeni değer girin.</p>
          </div>

          <div class="form-group">
            <label>Phone Number ID</label>
            <input type="text" class="form-control" id="phoneNumberId" placeholder="WhatsApp Business Phone Number ID" value="${escapeHtml(s.phoneNumberId || '')}">
          </div>

          <div class="form-group">
            <label>API Versiyonu</label>
            <select class="form-control" id="apiVersion">
              <option value="v21.0" ${s.apiVersion === 'v21.0' ? 'selected' : ''}>v21.0</option>
              <option value="v20.0" ${s.apiVersion === 'v20.0' ? 'selected' : ''}>v20.0</option>
              <option value="v19.0" ${s.apiVersion === 'v19.0' ? 'selected' : ''}>v19.0</option>
              <option value="v18.0" ${s.apiVersion === 'v18.0' ? 'selected' : ''}>v18.0</option>
            </select>
          </div>

          <div class="btn-group">
            <button type="submit" class="btn btn-primary">API Ayarlarını Kaydet</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Test Mesajı Gönder</h3>
        </div>

        <div class="form-group">
          <label>Test Telefon Numarası</label>
          <input type="text" class="form-control" id="testPhone" placeholder="905xxxxxxxxx">
        </div>

        <div class="form-group">
          <label>Test Mesajı</label>
          <textarea class="form-control" id="testMessage" rows="3" placeholder="Bu bir test mesajıdır.">Bu bir test mesajıdır - WhatsApp Toplu Mesaj Gönderici</textarea>
        </div>

        <button class="btn btn-secondary" id="btnSendTest">Test Mesajı Gönder</button>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Görünüm Ayarları</h3>
        </div>

        <div class="form-group">
          <label>Tema</label>
          <select class="form-control" id="themeSelect">
            <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Açık Tema</option>
            <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Karanlık Tema</option>
          </select>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title" style="margin-bottom:12px">Güvenlik Bilgisi</h3>
        <p style="font-size:14px;color:var(--text-muted);line-height:1.7">
          API token bilgileriniz AES-256-GCM şifreleme ile yerel olarak saklanır.
          Ayarlar JSON formatında uygulama veri klasöründe tutulur.
          Hassas veriler asla düz metin olarak kaydedilmez.
        </p>
      </div>
    `;
  },

  bindEvents() {
    document.getElementById('apiSettingsForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const apiToken = document.getElementById('apiToken').value;
      const phoneNumberId = document.getElementById('phoneNumberId').value.trim();
      const apiVersion = document.getElementById('apiVersion').value;

      try {
        const credentials = { phoneNumberId, apiVersion };
        if (apiToken && !apiToken.startsWith('••••')) {
          credentials.apiToken = apiToken;
        } else if (apiToken.startsWith('••••')) {
          // keep existing token
        } else {
          credentials.apiToken = '';
        }

        const saved = await window.api.settings.saveApi(credentials);
        AppState.settings = { ...AppState.settings, ...saved };
        App.updateApiStatus();
        showToast('API ayarları kaydedildi', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('btnSendTest')?.addEventListener('click', async () => {
      const to = document.getElementById('testPhone').value.trim();
      const message = document.getElementById('testMessage').value.trim();

      if (!to || !message) {
        showToast('Telefon numarası ve mesaj gerekli', 'warning');
        return;
      }

      try {
        await window.api.whatsapp.sendTest({ to, message });
        showToast('Test mesajı başarıyla gönderildi', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('themeSelect')?.addEventListener('change', async (e) => {
      const theme = e.target.value;
      document.documentElement.setAttribute('data-theme', theme);
      try {
        await window.api.settings.update({ theme });
        AppState.settings.theme = theme;
        showToast('Tema güncellendi', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
};
