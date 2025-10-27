// Сервис для работы с API новостей
class NewsService {
    constructor() {
        this.baseUrl = '/api/News';    // NewsController
        this.searchUrl = '/api/Search';// SearchController
    }

    // Получить топ новостей
    async getTopHeadlines(country = 'us', category = 'general') {
        try {
            const response = await fetch(`${this.baseUrl}?country=${country}&category=${category}`);
            if (!response.ok) throw new Error('Ошибка загрузки новостей');
            return await response.json();
        } catch (error) {
            console.error('NewsService error:', error);
            throw error;
        }
    }

    // Поиск (с учетом страны)
    async searchNews(query, country = 'us') {
        try {
            const url = `${this.searchUrl}?query=${encodeURIComponent(query)}&country=${encodeURIComponent(country)}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('Ошибка поиска');
            const results = await response.json();
            console.log('🔍 Search results count:', results.length);
            return results;
        } catch (error) {
            console.error('❌ Search error:', error);
            throw error;
        }
    }
}
