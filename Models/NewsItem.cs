using System;

namespace DZ_SPA_PWA.Models
{
    public class NewsItem
    {
        public string Id { get; set; }             // Можно генерировать GUID или использовать URL
        public string Title { get; set; }
        public string Description { get; set; }
        public string Content { get; set; }        // ДОБАВИЛИ
        public string Url { get; set; }
        public string ImageUrl { get; set; }
        public DateTime PublishedAt { get; set; }
        public string Source { get; set; }
        public string Category { get; set; }       // ДОБАВИЛИ
    }
}