using System.Text.Json;
using DZ_SPA_PWA.Models;

namespace DZ_SPA_PWA.Services
{
    public class NewsService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _configuration;

        public NewsService(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _configuration = configuration;
        }

        public async Task<List<NewsItem>> GetTopHeadlinesAsync(string country = "us", string category = null)
        {
            try
            {
                var apiKey = _configuration["NewsApi:ApiKey"];
                Console.WriteLine($"NewsAPI Key: {!string.IsNullOrEmpty(apiKey)}");

                // Без ключа — отдаём тестовые данные
                if (string.IsNullOrEmpty(apiKey))
                {
                    Console.WriteLine("No API key, using test data");
                    return await GetTestNewsAsync(category);
                }

                // Собираем URL корректно, включая category если она есть
                // https://newsapi.org/docs/endpoints/top-headlines
                var qs = new List<string> { $"country={country}" };
                if (!string.IsNullOrWhiteSpace(category) && category != "general")
                    qs.Add($"category={Uri.EscapeDataString(category)}");

                // (опционально) можешь добавить q= для ключевого слова, если когда-нибудь понадобится
                // qs.Add($"q={Uri.EscapeDataString("что-то")}");

                // рекомендуем ограничить размер страницы (free план всё равно ограничивает объём)
                qs.Add("pageSize=50");

                var url = $"https://newsapi.org/v2/top-headlines?{string.Join("&", qs)}&apiKey={apiKey}";
                Console.WriteLine($"TopHeadlines URL: {url}");

                using var handler = new HttpClientHandler
                {
                    ServerCertificateCustomValidationCallback = (message, cert, chain, errors) => true
                };
                using var client = new HttpClient(handler);
                client.DefaultRequestHeaders.Add("User-Agent", "NewsApp/1.0");

                var response = await client.GetAsync(url);
                if (!response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"TopHeadlines HTTP {(int)response.StatusCode}");
                    return await GetTestNewsAsync(category);
                }

                var json = await response.Content.ReadAsStringAsync();
                var apiResponse = JsonSerializer.Deserialize<NewsApiResponse>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (apiResponse?.Articles == null || apiResponse.Articles.Count == 0)
                {
                    // Подстраховка: если ничего не нашли (или ограничения free плана), пробуем fallback через "everything"
                    Console.WriteLine("TopHeadlines empty, try fallback everything");
                    return await SearchNewsAsync("", country); // пустой запрос → ниже подберём язык/страны
                }

                // Маппинг в твой NewsItem
                var items = apiResponse.Articles.Select(a => new NewsItem
                {
                    Id = Guid.NewGuid().ToString("N"),
                    Title = a.Title ?? "",
                    Description = a.Description ?? "",
                    Url = a.Url,
                    ImageUrl = a.UrlToImage,
                    PublishedAt = a.PublishedAt ?? DateTime.Now,
                    Source = a.Source?.Name ?? "Unknown",
                    Category = category ?? "general"
                }).ToList();

                return items;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ Error: {ex.Message}");
                return await GetTestNewsAsync(category);
            }
        }


        public async Task<List<NewsItem>> SearchNewsAsync(string query, string country = "us")
        {
            try
            {
                var apiKey = _configuration["NewsApi:ApiKey"];
                if (string.IsNullOrEmpty(apiKey))
                    return await GetTestNewsAsync();

                // Определяем язык: если в запросе есть кириллица или страна "ru" — используем ru, иначе en
                bool hasCyrillic = !string.IsNullOrWhiteSpace(query) && query.Any(ch => ch >= 0x0400 && ch <= 0x04FF);
                string language = (hasCyrillic || string.Equals(country, "ru", StringComparison.OrdinalIgnoreCase)) ? "ru" : "en";

                // https://newsapi.org/docs/endpoints/everything
                // Параметры: язык, сортировка по дате, ограничение количества
                var q = string.IsNullOrWhiteSpace(query) ? "" : Uri.EscapeDataString(query);
                var url = $"https://newsapi.org/v2/everything?q={q}&language={language}&sortBy=publishedAt&pageSize=50&apiKey={apiKey}";
                Console.WriteLine($"NewsAPI Search URL: {url}");

                using var handler = new HttpClientHandler
                {
                    ServerCertificateCustomValidationCallback = (message, cert, chain, errors) => true
                };
                using var client = new HttpClient(handler);
                client.DefaultRequestHeaders.Add("User-Agent", "NewsApp/1.0");

                var response = await client.GetAsync(url);
                if (!response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"Search HTTP {(int)response.StatusCode}");
                    return await GetTestNewsAsync();
                }

                var json = await response.Content.ReadAsStringAsync();
                var apiResponse = JsonSerializer.Deserialize<NewsApiResponse>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                var items = (apiResponse?.Articles ?? new List<NewsApiArticle>())
                    .Select(a => new NewsItem
                    {
                        Id = Guid.NewGuid().ToString("N"),
                        Title = a.Title ?? "",
                        Description = a.Description ?? "",
                        Url = a.Url,
                        ImageUrl = a.UrlToImage,
                        PublishedAt = a.PublishedAt ?? DateTime.Now,
                        Source = a.Source?.Name ?? "Unknown",
                        Category = "general"
                    })
                    // иногда попадаются дубликаты/пустые — фильтруем
                    .Where(n => !string.IsNullOrWhiteSpace(n.Title) || !string.IsNullOrWhiteSpace(n.Description))
                    .Take(100)
                    .ToList();

                return items;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ Search error: {ex.Message}");
                return await GetTestNewsAsync();
            }
        }


        // Модели для NewsAPI
        public class NewsApiResponse
        {
            public string Status { get; set; }
            public int TotalResults { get; set; }
            public List<NewsApiArticle> Articles { get; set; }
        }

        public class NewsApiArticle
        {
            public NewsSource Source { get; set; }
            public string Author { get; set; }
            public string Title { get; set; }
            public string Description { get; set; }
            public string Url { get; set; }
            public string UrlToImage { get; set; }
            public DateTime? PublishedAt { get; set; }
            public string Content { get; set; }
        }

        public class NewsSource
        {
            public string Id { get; set; }
            public string Name { get; set; }
        }

        // Тестовые данные как fallback
        public async Task<List<NewsItem>> GetTestNewsAsync(string category = "general")
        {
            await Task.Delay(100);

            var testNews = new List<NewsItem>
            {
                new NewsItem
                {
                    Id = "1",
                    Title = "Fallback: Тестовая новость 1",
                    Description = "Используются тестовые данные (API не ответил)",
                    Content = "Проверьте API ключ и подключение к интернету",
                    Url = "https://example.com/1",
                    ImageUrl = "/images/no-image.png",
                    PublishedAt = DateTime.Now,
                    Source = "Система",
                    Category = "technology"
                }
            };

            if (category != "general")
            {
                testNews = testNews.Where(n => n.Category == category).ToList();
            }

            return testNews;
        }
    }
}