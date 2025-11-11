import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { AnimeCard } from "@/components/AnimeCard";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface Anime {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  total_episodes: number;
  status: string;
}

const Browse = () => {
  const [animeList, setAnimeList] = useState<Anime[]>([]);
  const [filteredAnime, setFilteredAnime] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchAnime();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = animeList.filter((anime) =>
        anime.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredAnime(filtered);
    } else {
      setFilteredAnime(animeList);
    }
  }, [searchQuery, animeList]);

  const fetchAnime = async () => {
    const { data, error } = await supabase
      .from("anime")
      .select("*")
      .order("title", { ascending: true });

    if (!error && data) {
      setAnimeList(data);
      setFilteredAnime(data);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="mb-2 text-4xl font-bold">Browse Anime</h1>
          <p className="text-muted-foreground">
            Discover your next favorite series
          </p>
        </div>

        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search anime..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] animate-pulse rounded-lg bg-muted"
              />
            ))}
          </div>
        ) : filteredAnime.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredAnime.map((anime) => (
              <AnimeCard
                key={anime.id}
                id={anime.id}
                title={anime.title}
                description={anime.description || undefined}
                coverImageUrl={anime.cover_image_url || undefined}
                totalEpisodes={anime.total_episodes}
                status={anime.status}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-border/40 bg-card p-12 text-center">
            <p className="text-lg text-muted-foreground">
              No anime found matching "{searchQuery}"
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Browse;
