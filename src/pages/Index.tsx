import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { AnimeCard } from "@/components/AnimeCard";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import heroBanner from "@/assets/hero-banner.jpg";

interface Anime {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  total_episodes: number;
  status: string;
}

const Index = () => {
  const [animeList, setAnimeList] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnime();
  }, []);

  const fetchAnime = async () => {
    const { data, error } = await supabase
      .from("anime")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12);

    if (!error && data) {
      setAnimeList(data);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative h-[600px] overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroBanner})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
        
        <div className="container relative z-10 flex h-full flex-col items-center justify-center text-center">
          <h1 className="mb-4 text-5xl font-bold tracking-tight animate-fade-in sm:text-7xl">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
              AniFlare
            </span>
          </h1>
          <p className="mb-8 max-w-2xl text-lg text-muted-foreground animate-fade-in sm:text-xl">
            Discover, stream, and organize your favorite anime. Create custom playlists and never miss an episode.
          </p>
          <div className="flex gap-4 animate-slide-up">
            <Button size="lg" asChild className="group">
              <Link to="/auth">
                <Sparkles className="mr-2 h-5 w-5 transition-transform group-hover:rotate-12" />
                Get Started
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/browse">Browse Anime</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured Anime Section */}
      <section className="container py-12">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-3xl font-bold">Featured Anime</h2>
          <Button variant="ghost" asChild>
            <Link to="/browse">View All</Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] animate-pulse rounded-lg bg-muted"
              />
            ))}
          </div>
        ) : animeList.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {animeList.map((anime) => (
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
              No anime available yet. Check back soon!
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default Index;
