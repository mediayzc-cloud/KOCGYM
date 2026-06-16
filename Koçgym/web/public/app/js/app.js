const App = {
  pages: {
    home: { title: 'Ana Ekran', module: HomePage },
    send: { title: 'Gönderim', module: SendPage },
    templates: { title: 'Şablonlar', module: TemplatesPage },
    history: { title: 'Geçmiş', module: HistoryPage },
    stats: { title: 'İstatistikler', module: StatsPage },
    logs: { title: 'Loglar', module: LogsPage },
    settings: { title: 'Ayarlar', module: SettingsPage }
  },

  async init() {
    try {
      const [settings, templates] = await Promise.all([
        window.api.settings.get(),
        window.api.templates.get()
      ]);
      AppState.settings = settings;
      AppState.templates = templates;

      const theme = settings.theme || 'light';
      document.documentElement.setAttribute('data-theme', theme);

      this.updateApiStatus();
      this.setupNavigation();
      this.setupThemeToggle();
      this.setupSidebarToggle();
      await this.navigate('home');
    } catch (err) {
      showToast('Uygulama başlatılırken hata oluştu: ' + err.message, 'error');
    }
  },

  updateApiStatus() {
    const badge = document.getElementById('apiStatus');
    const hasApi = AppState.settings.phoneNumberId && AppState.settings.apiToken;
    if (badge) {
      badge.classList.toggle('connected', !!hasApi);
      badge.querySelector('.status-dot').style.background = hasApi ? 'var(--success)' : 'var(--danger)';
    }
  },

  setupNavigation() {
    document.querySelectorAll('.nav-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const page = item.dataset.page;
        this.navigate(page);
        document.getElementById('sidebar')?.classList.remove('open');
      });
    });
  },

  setupThemeToggle() {
    document.getElementById('themeToggle')?.addEventListener('click', async () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try {
        await window.api.settings.update({ theme: next });
        AppState.settings.theme = next;
      } catch {
        // ignore
      }
    });
  },

  setupSidebarToggle() {
    document.getElementById('menuToggle')?.addEventListener('click', () => {
      document.getElementById('sidebar')?.classList.toggle('open');
    });
  },

  async navigate(pageName) {
    const page = this.pages[pageName];
    if (!page) return;

    AppState.currentPage = pageName;

    document.querySelectorAll('.nav-item').forEach((item) => {
      item.classList.toggle('active', item.dataset.page === pageName);
    });

    document.getElementById('pageTitle').textContent = page.title;

    if (pageName === 'history') await HistoryPage.loadHistory();
    if (pageName === 'stats') await StatsPage.loadStats();
    if (pageName === 'logs') await LogsPage.loadLogs();

    const content = document.getElementById('pageContent');
    content.innerHTML = page.module.render();
    page.module.bindEvents();
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
