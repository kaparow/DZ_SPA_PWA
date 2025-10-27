using DZ_SPA_PWA.Models;
using DZ_SPA_PWA.Services;
using Microsoft.AspNetCore.Mvc;

namespace DZ_SPA_PWA.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NewsController : ControllerBase
    {
        private readonly NewsService _newsService;

        public NewsController(NewsService newsService)
        {
            _newsService = newsService;
        }

        [HttpGet]
        public async Task<IActionResult> Get(string country = "ru", string category = null)
        {
            try
            {
                var news = await _newsService.GetTopHeadlinesAsync(country, category);
                return Ok(news);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"NewsController error: {ex.Message}");
                return StatusCode(500, new { error = ex.Message });
            }
        }
    }
}