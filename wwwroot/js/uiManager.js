// Управление интерфейсом и отрисовкой новостей
class UIManager {
    constructor() {
        this.newsContainer = document.getElementById('newsContainer');
    }

    showLoading() {
        if (!this.newsContainer) this.newsContainer = document.getElementById('newsContainer');
        if (!this.newsContainer) return;
        this.newsContainer.innerHTML = `<div class="loading">Загрузка...</div>`;
    }

    showError(message = 'Произошла ошибка') {
        if (!this.newsContainer) this.newsContainer = document.getElementById('newsContainer');
        if (!this.newsContainer) return;
        this.newsContainer.innerHTML = `
            <div class="loading"><div>⚠️ ${this.escapeHtml(message)}</div></div>
        `;
    }

    displayNews(newsItems) {
        if (!this.newsContainer) this.newsContainer = document.getElementById('newsContainer');
        if (!this.newsContainer) {
            console.error('❌ News container not found in displayNews');
            return;
        }
        if (!Array.isArray(newsItems) || newsItems.length === 0) {
            this.newsContainer.innerHTML = `
                <div class="loading"><div>😔 Новости не найдены</div></div>
            `;
            return;
        }
        const html = newsItems.map(item => this.createNewsCard(item)).join('');
        this.newsContainer.innerHTML = html;
    }

    createNewsCard(newsItem) {
        const isFav = favoritesManager.isFavoriteSync(newsItem.id);
        const date = this.formatDate(newsItem.publishedAt);
        const sourceName = this.getSourceName(newsItem.source);
        const description = this.makeDescription(newsItem);
        const imageHtml = this.renderImage(newsItem.imageUrl, newsItem.title);

        return `
            <div class="news-card" data-news-id="${newsItem.id}">
                ${imageHtml}
                <h3>${this.escapeHtml(newsItem.title || '')}</h3>
                <p>${this.escapeHtml(description)}</p>
                <div class="news-meta">
                    <div>
                        <span class="news-source">${this.escapeHtml(sourceName)}</span>
                        <span class="news-date">${date}</span>
                    </div>
                    <button class="favorite-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite(this, '${newsItem.id}')">
                        ${isFav ? '⭐' : '☆'}
                    </button>
                </div>
                <div class="news-actions">
                    <a href="${this.escapeUrl(newsItem.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-link">Читать источник →</a>
                </div>
            </div>
        `;
    }

    makeDescription(item) {
        const raw = (item.description || item.content || '').trim();
        return this.truncateText(raw, 280);
    }

    truncateText(text, maxLength = 280) {
        if (!text) return 'Описание отсутствует';
        if (text.length <= maxLength) return text;
        const cut = text.slice(0, maxLength);
        const lastSpace = cut.lastIndexOf(' ');
        return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut) + '…';
    }

    getSourceName(source) {
        if (!source || source === 'Unknown') return 'Источник';
        return String(source).replace(/_/g, ' ').trim() || 'Источник';
    }

    formatDate(dateStr) {
        if (!dateStr) return '';
        try { return new Date(dateStr).toLocaleDateString('ru-RU'); }
        catch { return ''; }
    }

    renderImage(imageUrl, title) {
        const safeTitle = this.escapeHtml(title || 'image');

        // Заглушка по умолчанию
        const fallback = `/images/no-image.png`;

        // Проверяем валидность ссылки
        if (!imageUrl || imageUrl === fallback ||
            String(imageUrl).includes('placeholder') ||
            !String(imageUrl).startsWith('http')) {
            return `<img src="${fallback}" alt="${safeTitle}" class="news-image">`;
        }

        // Создаём обёртку с временной заглушкой (мгновенно отображается)
        const imgId = `img_${Math.random().toString(36).substring(2, 9)}`;
        setTimeout(() => {
            const el = document.getElementById(imgId);
            if (el && !el.dataset.loaded) {
                el.src = fallback;     // подменяем, если не загрузилось вовремя
            }
        }, 1500); // ⏱ таймаут 1.5 сек

        // возвращаем <img>, у которого onload отметит успешную загрузку
        return `
        <img id="${imgId}" 
             src="${this.escapeUrl(imageUrl)}" 
             alt="${safeTitle}" 
             class="news-image"
             onload="this.dataset.loaded=true"
             onerror="this.src='${fallback}'">
    `;
    }


    escapeHtml(text) {
        const s = String(text ?? '');
        return s.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    escapeUrl(url) {
        try { return encodeURI(String(url ?? '')); }
        catch { return '#'; }
    }
}

const uiManager = new UIManager();
