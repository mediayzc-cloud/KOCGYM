const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

class EncryptionService {
  constructor(userDataPath) {
    this.keyPath = path.join(userDataPath, '.encryption-key');
    this.key = this._loadOrCreateKey();
  }

  _loadOrCreateKey() {
    try {
      if (fs.existsSync(this.keyPath)) {
        return fs.readFileSync(this.keyPath);
      }
      const key = crypto.randomBytes(KEY_LENGTH);
      fs.writeFileSync(this.keyPath, key, { mode: 0o600 });
      return key;
    } catch (err) {
      return crypto.scryptSync('whatsapp-toplu-mesaj-default', 'salt-v1', KEY_LENGTH);
    }
  }

  encrypt(text) {
    if (!text) return '';
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, this.key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }

  decrypt(payload) {
    if (!payload) return '';
    try {
      const [ivHex, authTagHex, encrypted] = payload.split(':');
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const decipher = crypto.createDecipheriv(ALGORITHM, this.key, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch {
      return '';
    }
  }
}

module.exports = EncryptionService;
