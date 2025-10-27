using DZ_SPA_PWA.Models;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;

namespace DZ_SPA_PWA.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<FavoriteNews> FavoriteNews { get; set; }

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            optionsBuilder.UseSqlite("Data Source=news.db");
        }
    }
}