using DZ_SPA_PWA.Models;
using DZ_SPA_PWA.Services;
using Microsoft.AspNetCore.Mvc;

namespace DZ_SPA_PWA.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SearchController : ControllerBase
    {
        private readonly NewsService _newsService;

        public SearchController(NewsService newsService)
        {
            _newsService = newsService;
        }

        [HttpGet]
        public async Task<IActionResult> Search([FromQuery] string query, [FromQuery] string country = "us")
        {
            try
            {
                Console.WriteLine($"🔍 SearchController called with query: '{query}', country: {country}");

                if (string.IsNullOrWhiteSpace(query))
                {
                    Console.WriteLine("❌ Search query is empty");
                    return BadRequest("Search query is required");
                }

                var news = await _newsService.SearchNewsAsync(query, country);
                Console.WriteLine($"🔍 SearchController returning {news.Count} results");

                return Ok(news);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ SearchController error: {ex.Message}");
                return StatusCode(500, new { error = ex.Message });
            }
        }
    }
}