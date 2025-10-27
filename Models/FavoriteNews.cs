using System.ComponentModel.DataAnnotations;

namespace DZ_SPA_PWA.Models
{
    public class FavoriteNews
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public string NewsId { get; set; }

        [Required]
        public string Title { get; set; }

        public string Description { get; set; }
        public string Url { get; set; }
        public string ImageUrl { get; set; }
        public DateTime PublishedAt { get; set; }
        public string Source { get; set; }
        public DateTime SavedAt { get; set; } = DateTime.Now;
    }
}