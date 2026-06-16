const fs = require('fs');
const path = require('path');

class HistoryService {
  constructor(userDataPath) {
    this.historyPath = path.join(userDataPath, 'history.json');
    this.history = this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.historyPath)) {
        return JSON.parse(fs.readFileSync(this.historyPath, 'utf8'));
      }
    } catch {
      // ignore
    }
    return [];
  }

  _save() {
    fs.writeFileSync(this.historyPath, JSON.stringify(this.history, null, 2), 'utf8');
  }

  add(record) {
    const entry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('tr-TR'),
      recipient: record.recipient || '',
      recipientName: record.recipientName || '',
      message: record.message || '',
      status: record.status || 'unknown',
      error: record.error || null,
      timestamp: new Date().toISOString()
    };
    this.history.unshift(entry);
    this._save();
    return entry;
  }

  addBatch(records) {
    return records.map((r) => this.add(r));
  }

  getAll(filters = {}) {
    let result = [...this.history];
    if (filters.status) {
      result = result.filter((h) => h.status === filters.status);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (h) =>
          h.recipient.includes(q) ||
          (h.recipientName && h.recipientName.toLowerCase().includes(q)) ||
          (h.message && h.message.toLowerCase().includes(q))
      );
    }
    if (filters.dateFrom) {
      result = result.filter((h) => h.date >= filters.dateFrom);
    }
    if (filters.dateTo) {
      result = result.filter((h) => h.date <= filters.dateTo);
    }
    return result;
  }

  getStats() {
    const total = this.history.length;
    const success = this.history.filter((h) => h.status === 'success').length;
    const failed = this.history.filter((h) => h.status === 'failed').length;
    const today = new Date().toISOString().split('T')[0];
    const todayCount = this.history.filter((h) => h.date === today).length;

    const byDate = {};
    this.history.forEach((h) => {
      byDate[h.date] = (byDate[h.date] || 0) + 1;
    });

    return {
      total,
      success,
      failed,
      successRate: total > 0 ? Math.round((success / total) * 100) : 0,
      todayCount,
      byDate
    };
  }

  clear() {
    this.history = [];
    this._save();
    return true;
  }
}

module.exports = HistoryService;
