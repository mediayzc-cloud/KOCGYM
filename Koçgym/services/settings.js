const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  theme: 'light',
  apiToken: '',
  phoneNumberId: '',
  apiVersion: 'v21.0',
  templates: [
    {
      id: 'default-1',
      name: 'Kampanya Daveti',
      content: 'Merhaba {AdSoyad}, kampanyamız hakkında bilgi vermek isteriz. Şehriniz: {Sehir}. İletişim: {Telefon}'
    },
    {
      id: 'default-2',
      name: 'Genel Bilgilendirme',
      content: 'Sayın {AdSoyad}, size özel tekliflerimiz hakkında bilgi almak ister misiniz?'
    }
  ],
  lastTemplateId: null
};

class SettingsService {
  constructor(userDataPath, encryptionService) {
    this.settingsPath = path.join(userDataPath, 'settings.json');
    this.encryption = encryptionService;
    this.settings = this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.settingsPath)) {
        const raw = JSON.parse(fs.readFileSync(this.settingsPath, 'utf8'));
        const merged = { ...DEFAULT_SETTINGS, ...raw };
        if (merged.apiToken) {
          merged.apiToken = this.encryption.decrypt(merged.apiToken);
        }
        return merged;
      }
    } catch {
      // fall through to defaults
    }
    return { ...DEFAULT_SETTINGS };
  }

  _save() {
    const toSave = { ...this.settings };
    if (toSave.apiToken) {
      toSave.apiToken = this.encryption.encrypt(toSave.apiToken);
    }
    fs.writeFileSync(this.settingsPath, JSON.stringify(toSave, null, 2), 'utf8');
  }

  getAll() {
    return { ...this.settings };
  }

  get(key) {
    return this.settings[key];
  }

  set(key, value) {
    this.settings[key] = value;
    this._save();
    return this.settings;
  }

  update(partial) {
    this.settings = { ...this.settings, ...partial };
    this._save();
    return this.getAll();
  }

  getTemplates() {
    return this.settings.templates || [];
  }

  saveTemplate(template) {
    const templates = this.getTemplates();
    const index = templates.findIndex((t) => t.id === template.id);
    if (index >= 0) {
      templates[index] = template;
    } else {
      template.id = template.id || `tpl-${Date.now()}`;
      templates.push(template);
    }
    this.settings.templates = templates;
    this._save();
    return template;
  }

  deleteTemplate(id) {
    this.settings.templates = this.getTemplates().filter((t) => t.id !== id);
    this._save();
    return true;
  }

  getApiCredentials() {
    return {
      apiToken: this.settings.apiToken || '',
      phoneNumberId: this.settings.phoneNumberId || '',
      apiVersion: this.settings.apiVersion || 'v21.0'
    };
  }

  saveApiCredentials({ apiToken, phoneNumberId, apiVersion }) {
    if (apiToken !== undefined) this.settings.apiToken = apiToken;
    if (phoneNumberId !== undefined) this.settings.phoneNumberId = phoneNumberId;
    if (apiVersion !== undefined) this.settings.apiVersion = apiVersion;
    this._save();
    return this.getApiCredentials();
  }
}

module.exports = SettingsService;
