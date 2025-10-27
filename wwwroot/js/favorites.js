// Управление избранными новостями (с клиентским кэшем)
class FavoritesManager {
    constructor() {
        this.baseUrl = '/api/Favorites';
        this._ids = new Set(); // кэш NewsId избранных
        console.log('⭐ FavoritesManager initialized with DB');
    }

    async ensureCache() {
        if (this._ids.size === 0) {
            await this.refreshCache();
        }
    }

    async refreshCache() {
        const list = await this.getFavorites();
        this._ids = new Set(list.map(x => x.newsId));
    }

    isFavoriteSync(newsId) {
        return this._ids.has(newsId);
    }

    // Toggle на сервере. Возвращает true, если ПОСЛЕ операции элемент в избранном
    async toggleFavorite(newsItem) {
        console.log('⭐ Toggle favorite for:', newsItem?.title);

        try {
            const favoriteData = {
                NewsId: newsItem.id,
                Title: newsItem.title,
                Description: newsItem.description,
                Url: newsItem.url,
                ImageUrl: newsItem.imageUrl,
                PublishedAt: newsItem.publishedAt,
                Source: newsItem.source
            };

            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(favoriteData)
            });

            const result = await response.json();

            if (result && result.action === 'removed') {
                this._ids.delete(newsItem.id);
                return false;
            } else {
                this._ids.add(newsItem.id);
                return true;
            }
        } catch (error) {
            console.error('❌ Toggle favorite error:', error);
            // При ошибке не меняем локальное состояние (возвращаем текущее)
            return this.isFavoriteSync(newsItem.id);
        }
    }

    async getFavorites() {
        try {
            const response = await fetch(this.baseUrl);
            if (!response.ok) throw new Error('Favorites fetch failed');
            const favorites = await response.json();
            console.log('⭐ Get favorites from DB:', favorites.length);
            return favorites;
        } catch (error) {
            console.error('❌ Get favorites error:', error);
            return [];
        }
    }

    async isFavorite(newsItem) {
        await this.ensureCache();
        return this.isFavoriteSync(newsItem.id);
    }
}

// Глобальный экземпляр
const favoritesManager = new FavoritesManager();
