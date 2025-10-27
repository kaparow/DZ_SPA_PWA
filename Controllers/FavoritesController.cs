using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DZ_SPA_PWA.Data;
using DZ_SPA_PWA.Models;

namespace DZ_SPA_PWA.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FavoritesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public FavoritesController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/favorites
        [HttpGet]
        public async Task<ActionResult<IEnumerable<FavoriteNews>>> GetFavorites()
        {
            return await _context.FavoriteNews
                .OrderByDescending(f => f.SavedAt)
                .ToListAsync();
        }

        // POST: api/favorites
        [HttpPost]
        public async Task<ActionResult<FavoriteNews>> AddToFavorites(FavoriteNews news)
        {
            // Проверяем, нет ли уже в избранном
            var existing = await _context.FavoriteNews
                .FirstOrDefaultAsync(f => f.NewsId == news.NewsId);

            if (existing != null)
            {
                // Удаляем если уже есть
                _context.FavoriteNews.Remove(existing);
                await _context.SaveChangesAsync();
                return Ok(new { action = "removed" });
            }

            // Добавляем новое
            news.SavedAt = DateTime.Now;
            _context.FavoriteNews.Add(news);
            await _context.SaveChangesAsync();

            return Ok(new { action = "added", news });
        }

        // DELETE: api/favorites/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> RemoveFromFavorites(int id)
        {
            var favorite = await _context.FavoriteNews.FindAsync(id);
            if (favorite == null)
            {
                return NotFound();
            }

            _context.FavoriteNews.Remove(favorite);
            await _context.SaveChangesAsync();

            return Ok(new { action = "removed" });
        }
    }
}