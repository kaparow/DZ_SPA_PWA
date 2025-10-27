// Главный файл приложения (SPA с hash-роутингом и полноценным рендером shell)
class NewsApp {
    constructor() {
        this.newsService = new NewsService();
        this.currentView = 'news';
        this.currentNews = [];
        this._debounceTimer = null;

        // Единый источник правды для страны/категории
        this.state = {
            country: 'us',
            category: 'general'
        };
    }

    init() {
        console.log('NewsApp инициализирован');

        // Навигация из заголовка (кнопки в Layout)
        this.setupHeaderNavListeners();

        // Роутинг
        router.register('news', (params) => this.routeNews(params));
        router.register('search', (params) => this.routeSearch(params));
        router.register('favorites', () => this.routeFavorites());
        router.start();
    }

    /* -------------------- ШАПКА/ТАБЫ -------------------- */
    setupHeaderNavListeners() {
        const searchTab = document.getElementById('searchTab');
        const favoritesTab = document.getElementById('favoritesTab');

        if (searchTab) {
            searchTab.addEventListener('click', (e) => {
                e.preventDefault();
                router.navigate('search', { country: this.state.country });
            });
        }
        if (favoritesTab) {
            favoritesTab.addEventListener('click', (e) => {
                e.preventDefault();
                router.navigate('favorites');
            });
        }
    }

    /* -------------------- РЕНДЕР SHELL ЛЕНТЫ -------------------- */
    renderFeedShell() {
        const appRoot = document.getElementById('news-app');
        if (!appRoot) return;

        appRoot.innerHTML = `
            <div class="news-filters">
                <select id="countrySelect" title="Страна">
                    <option value="us">🇺🇸 США</option>
                    <option value="ru">🇷🇺 Россия</option>
                    <option value="de">🇩🇪 Германия</option>
                    <option value="gb">🇬🇧 Великобритания</option>
                    <option value="ca">🇨🇦 Канада</option>
                    <option value="au">🇦🇺 Австралия</option>
                    <option value="fr">🇫🇷 Франция</option>
                </select>

                <select id="categorySelect" title="Категория">
                    <option value="general">Общее</option>
                    <option value="technology">Технологии</option>
                    <option value="science">Наука</option>
                    <option value="business">Бизнес</option>
                    <option value="health">Здоровье</option>
                    <option value="sports">Спорт</option>
                    <option value="entertainment">Развлечения</option>
                </select>
            </div>

            <div id="newsContainer" class="news-container">
                <div class="loading">Загрузка новостей...</div>
            </div>
        `;

        // Синхронизируем значения селектов с state
        const countrySelect = document.getElementById('countrySelect');
        const categorySelect = document.getElementById('categorySelect');
        if (countrySelect) countrySelect.value = this.state.country;
        if (categorySelect) categorySelect.value = this.state.category;

        // Навешиваем обработчики (после перерисовки shell)
        if (countrySelect) {
            countrySelect.addEventListener('change', () => {
                this.state.country = countrySelect.value || 'us';
                router.navigate('news', {
                    country: this.state.country,
                    category: this.state.category
                });
            });
        }
        if (categorySelect) {
            categorySelect.addEventListener('change', () => {
                this.state.category = categorySelect.value || 'general';
                router.navigate('news', {
                    country: this.state.country,
                    category: this.state.category
                });
            });
        }

        // Обновим ссылку контейнера в UI-менеджере
        uiManager.newsContainer = document.getElementById('newsContainer');
    }

    /* -------------------- МАРШРУТЫ -------------------- */

    // #/news?country=ru&category=technology
    routeNews(params = {}) {
        this.currentView = 'news';

        // Обновляем state из URL (если есть)
        if (params.country) this.state.country = params.country;
        if (params.category) this.state.category = params.category;

        // Полностью перерисовываем shell ленты (убираем UI поиска/избранного)
        this.renderFeedShell();

        // Загружаем ленту
        this.loadNews();
    }

    // #/search?q=нефть&country=ru
    routeSearch(params = {}) {
        this.currentView = 'search';

        const mainCountry = params.country || this.state.country || 'us';
        const qInit = params.q || '';

        const appRoot = document.getElementById('news-app');
        if (appRoot) {
            appRoot.innerHTML = `
                <div class="news-filters">
                    <div class="search-container-large" style="display:flex; gap:8px; flex-wrap:wrap;">
                        <select id="searchCountrySelect" title="Страна новостей">
                            <option value="us" ${mainCountry === 'us' ? 'selected' : ''}>🇺🇸 США</option>
                            <option value="ru" ${mainCountry === 'ru' ? 'selected' : ''}>🇷🇺 Россия</option>
                            <option value="de" ${mainCountry === 'de' ? 'selected' : ''}>🇩🇪 Германия</option>
                        </select>
                        <input type="text" id="globalSearchInput" placeholder="Введите поисковый запрос..."
                               value="${this.escapeHtml(qInit)}" style="flex:1; min-width:260px;" />
                        <button class="btn btn-primary" id="searchButton">🔍 Найти</button>
                        <button class="btn btn-secondary" id="backToNews">← Новостная лента</button>
                    </div>
                </div>
                <div id="newsContainer" class="news-container">
                    <div class="loading">${qInit ? 'Загрузка...' : 'Введите поисковый запрос выше'}</div>
                </div>
            `;

            document.getElementById('searchButton').addEventListener('click', () => this.performGlobalSearch());
            const input = document.getElementById('globalSearchInput');
            input.addEventListener('keypress', (e) => { if (e.key === 'Enter') this.performGlobalSearch(); });
            input.addEventListener('input', () => this.debounce(() => {
                const q = input.value.trim();
                if (q.length >= 3) this.performGlobalSearch(true);
            }, 450));

            // «Вернуться к ленте» — как кнопка из Layout: перерисовываем shell и грузим ленту
            document.getElementById('backToNews').addEventListener('click', () => {
                router.navigate('news', {
                    country: this.state.country,
                    category: this.state.category
                });
            });

            uiManager.newsContainer = document.getElementById('newsContainer');
        }

        if (qInit) this.performGlobalSearch();
    }

    // #/favorites
    routeFavorites() {
        this.currentView = 'favorites';

        const appRoot = document.getElementById('news-app');
        if (appRoot) {
            appRoot.innerHTML = `
                <div class="news-filters">
                    <button class="btn btn-secondary" id="backToNews">← Новостная лента</button>
                </div>
                <div id="newsContainer" class="news-container">
                    <div class="loading">Загрузка избранного...</div>
                </div>
            `;

            document.getElementById('backToNews').addEventListener('click', () => {
                router.navigate('news', {
                    country: this.state.country,
                    category: this.state.category
                });
            });

            uiManager.newsContainer = document.getElementById('newsContainer');
            this.loadFavorites();
        }
    }

    /* -------------------- ЗАГРУЗКА ДАННЫХ -------------------- */

    async loadNews() {
        try {
            uiManager.showLoading();
            await favoritesManager.ensureCache();

            const country = this.state.country || 'us';
            const category = this.state.category || 'general';

            const news = await this.newsService.getTopHeadlines(country, category);
            this.currentNews = news;
            uiManager.displayNews(news);

            try { localStorage.setItem('lastFeed', JSON.stringify(news)); } catch { }
        } catch (error) {
            console.error('Load news error:', error);
            const cached = localStorage.getItem('lastFeed');
            if (cached) {
                const news = JSON.parse(cached);
                this.currentNews = news;
                uiManager.displayNews(news);
                showNotification('Вы оффлайн. Показана последняя сохранённая лента.');
            } else {
                uiManager.showError('Не удалось загрузить новости.');
            }
        }
    }

    async loadFavorites() {
        try {
            uiManager.showLoading();
            const favorites = await favoritesManager.getFavorites();
            await favoritesManager.refreshCache();

            if (!favorites || favorites.length === 0) {
                document.getElementById('newsContainer').innerHTML = `
                    <div class="loading"><div>⭐ В избранном пока нет новостей</div></div>
                `;
                this.currentNews = [];
                return;
            }

            const newsItems = favorites.map(fav => ({
                id: fav.newsId,
                title: fav.title,
                description: fav.description,
                url: fav.url,
                imageUrl: fav.imageUrl,
                publishedAt: fav.publishedAt,
                source: fav.source
            }));

            this.currentNews = newsItems;
            uiManager.displayNews(newsItems);
        } catch (error) {
            console.error('Load favorites error:', error);
            uiManager.showError('Ошибка загрузки избранного');
        }
    }

    /* -------------------- ПОИСК -------------------- */

    // silent=true — без всплывающих ошибок
    async performGlobalSearch(silent = false) {
        try {
            const searchInput = document.getElementById('globalSearchInput');
            const countrySelect = document.getElementById('searchCountrySelect')
                || document.getElementById('countrySelect');
            uiManager.newsContainer = document.getElementById('newsContainer');

            if (!searchInput || !uiManager.newsContainer || !countrySelect) return;

            const query = searchInput.value.trim();
            const country = countrySelect.value || 'us';
            if (!query) {
                if (!silent) alert('Введите поисковый запрос');
                return;
            }

            // Выбранная страна поиска становится текущей для ленты
            this.state.country = country;

            // Обновляем URL (replace, чтобы не плодить историю)
            router.navigate('search', { q: query, country }, true);

            uiManager.showLoading();
            await favoritesManager.ensureCache();

            const news = await this.newsService.searchNews(query, country);
            this.currentNews = news;
            uiManager.displayNews(news);
        } catch (error) {
            console.error('Perform search error:', error);
            if (!silent) uiManager.showError('Не удалось выполнить поиск');
        }
    }

    /* -------------------- УТИЛИТЫ -------------------- */
    debounce(fn, ms) {
        clearTimeout(this._debounceTimer);
        this._debounceTimer = setTimeout(fn, ms);
    }

    escapeHtml(text) {
        const s = String(text ?? '');
        return s.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}

// Глобальный экземпляр
let app;
document.addEventListener('DOMContentLoaded', function () {
    app = new NewsApp();
    app.init();
});

// Глобальная функция для кнопки звезды (toggle)
async function toggleFavorite(button, newsId) {
    const newsItem = app.currentNews.find(item => item.id === newsId);
    if (!newsItem) return;

    const wasAdded = await favoritesManager.toggleFavorite(newsItem);
    button.classList.toggle('active', wasAdded);
    button.innerHTML = wasAdded ? '⭐' : '☆';

    if (app.currentView === 'favorites') {
        await app.loadFavorites();
    }

    showNotification(wasAdded ? 'Новость добавлена в избранное!' : 'Новость удалена из избранного');
}

function showNotification(message) {
    const n = document.createElement('div');
    n.className = 'notice';
    n.textContent = message;
    Object.assign(n.style, {
        position: 'fixed',
        right: '16px',
        bottom: '16px',
        padding: '10px 14px',
        background: '#1f2937',
        color: '#fff',
        borderRadius: '8px',
        zIndex: '9999'
    });
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 2000);
}
