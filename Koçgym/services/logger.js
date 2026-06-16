const fs = require('fs');
const path = require('path');

class LoggerService {
  constructor(userDataPath) {
    this.logDir = path.join(userDataPath, 'logs');
    this.logFile = path.join(this.logDir, 'app.log');
    this._ensureDir();
  }

  _ensureDir() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  _format(level, message, meta) {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` | ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}\n`;
  }

  _write(level, message, meta) {
    const line = this._format(level, message, meta);
    try {
      fs.appendFileSync(this.logFile, line, 'utf8');
    } catch {
      // ignore write failures
    }
    return { level, message, meta, timestamp: new Date().toISOString() };
  }

  info(message, meta) {
    return this._write('info', message, meta);
  }

  warn(message, meta) {
    return this._write('warn', message, meta);
  }

  error(message, meta) {
    return this._write('error', message, meta);
  }

  getLogs(limit = 500) {
    try {
      if (!fs.existsSync(this.logFile)) return [];
      const content = fs.readFileSync(this.logFile, 'utf8');
      const lines = content.trim().split('\n').filter(Boolean);
      return lines.slice(-limit).reverse().map((line) => {
        const match = line.match(/^\[(.+?)\] \[(.+?)\] (.+)$/);
        if (!match) return { timestamp: '', level: 'info', message: line };
        return {
          timestamp: match[1],
          level: match[2].toLowerCase(),
          message: match[3]
        };
      });
    } catch {
      return [];
    }
  }

  clearLogs() {
    try {
      fs.writeFileSync(this.logFile, '', 'utf8');
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = LoggerService;
