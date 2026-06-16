const https = require('https');

class WhatsAppApiService {
  constructor(settingsService, loggerService, historyService) {
    this.settings = settingsService;
    this.logger = loggerService;
    this.history = historyService;
  }

  _request(url, options, body) {
    return new Promise((resolve, reject) => {
      const req = https.request(url, options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : {};
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(parsed);
            } else {
              const errMsg = parsed.error?.message || parsed.message || `HTTP ${res.statusCode}`;
              reject(new Error(errMsg));
            }
          } catch {
            reject(new Error(`Geçersiz API yanıtı: ${data}`));
          }
        });
      });
      req.on('error', (err) => reject(new Error(`Bağlantı hatası: ${err.message}`)));
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  async sendMessage(to, message, recipientName = '') {
    const { apiToken, phoneNumberId, apiVersion } = this.settings.getApiCredentials();

    if (!apiToken || !phoneNumberId) {
      throw new Error('API Token ve Phone Number ID ayarlanmamış. Lütfen Ayarlar sayfasından yapılandırın.');
    }

    const cleanPhone = String(to).replace(/\D/g, '');
    const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

    const body = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: cleanPhone,
      type: 'text',
      text: { preview_url: false, body: message }
    };

    try {
      const result = await this._request(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`
        }
      }, body);

      this.logger.info('Mesaj gönderildi', { to: cleanPhone, messageId: result.messages?.[0]?.id });
      this.history.add({
        recipient: cleanPhone,
        recipientName,
        message,
        status: 'success'
      });

      return { success: true, data: result };
    } catch (err) {
      this.logger.error('Mesaj gönderilemedi', { to: cleanPhone, error: err.message });
      this.history.add({
        recipient: cleanPhone,
        recipientName,
        message,
        status: 'failed',
        error: err.message
      });
      throw err;
    }
  }

  async sendTestMessage(to, message) {
    return this.sendMessage(to, message, 'Test Alıcı');
  }

  async sendBulk(contacts, messageTemplate, onProgress) {
    const results = { success: [], failed: [], total: contacts.length };

    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i];
      const message = this._fillTemplate(messageTemplate, contact);

      try {
        await this.sendMessage(contact.phone, message, contact.name);
        results.success.push({ ...contact, message });
      } catch (err) {
        results.failed.push({ ...contact, message, error: err.message });
      }

      if (onProgress) {
        onProgress({
          current: i + 1,
          total: contacts.length,
          contact,
          success: results.success.length,
          failed: results.failed.length
        });
      }

      // Rate limiting - WhatsApp API için kısa bekleme
      if (i < contacts.length - 1) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    }

    return results;
  }

  _fillTemplate(template, contact) {
    return template
      .replace(/\{AdSoyad\}/gi, contact.name || '')
      .replace(/\{Telefon\}/gi, contact.phone || '')
      .replace(/\{Sehir\}/gi, contact.city || '')
      .replace(/\{Not\}/gi, contact.note || '');
  }
}

module.exports = WhatsAppApiService;
