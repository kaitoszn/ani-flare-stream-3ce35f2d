import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Play, Plus } from "lucide-react";

interface Anime {
  id: string;
  title: string;
  description: string | null;
  banner_image_url: string | null;
  total_episodes: number;
  status: string;
}

interface Season {
  id: string;
  season_number: number;
  title: string;
  description: string | null;
}

interface Episode {
  id: string;
  episode_number: number;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  duration_minutes: number | null;
}

const AnimeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [anime, setAnime] = useState<Anime | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [episodes, setEpisodes] = useState<{ [key: string]: Episode[] }>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
    if (id) {
      fetchAnimeDetails();
    }
  }, [id]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchAnimeDetails = async () => {
    if (!id) return;

    // Fetch anime
    const { data: animeData, error: animeError } = await supabase
      .from("anime")
      .select("*")
      .eq("id", id)
      .single();

    if (animeError || !animeData) {
      toast.error("Anime not found");
      navigate("/browse");
      return;
    }

    setAnime(animeData);

    // Fetch seasons
    const { data: seasonsData, error: seasonsError } = await supabase
      .from("seasons")
      .select("*")
      .eq("anime_id", id)
      .order("season_number", { ascending: true });

    if (!seasonsError && seasonsData) {
      setSeasons(seasonsData);

      // Fetch episodes for each season
      const episodesMap: { [key: string]: Episode[] } = {};
      for (const season of seasonsData) {
        const { data: episodesData } = await supabase
          .from("episodes")
          .select("*")
          .eq("season_id", season.id)
          .order("episode_number", { ascending: true });

        if (episodesData) {
          episodesMap[season.id] = episodesData;
        }
      }
      setEpisodes(episodesMap);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-64 rounded-lg bg-muted" />
            <div className="h-8 w-64 rounded bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!anime) return null;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Banner Section */}
      <div className="relative h-96 overflow-hidden">
        {anime.banner_image_url ? (
          <img
            src={anime.banner_image_url}
            alt={anime.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 to-accent/20" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        
        <div className="container absolute bottom-0 left-0 right-0 pb-8">
          <h1 className="mb-2 text-5xl font-bold">{anime.title}</h1>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{anime.total_episodes} Episodes</Badge>
            <Badge variant={anime.status === "completed" ? "default" : "outline"}>
              {anime.status}
            </Badge>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {anime.description && (
          <Card className="mb-8 border-border/40">
            <CardHeader>
              <CardTitle>Synopsis</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{anime.description}</p>
            </CardContent>
          </Card>
        )}

        {seasons.length > 0 ? (
          <div className="space-y-8">
            {seasons.map((season) => (
              <Card key={season.id} className="border-border/40">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Season {season.season_number}: {season.title}</CardTitle>
                      {season.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {season.description}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {episodes[season.id]?.map((episode) => (
                      <Card key={episode.id} className="border-border/40">
                        <CardContent className="p-4">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-semibold text-primary">
                              Episode {episode.episode_number}
                            </span>
                            {episode.duration_minutes && (
                              <span className="text-xs text-muted-foreground">
                                {episode.duration_minutes}m
                              </span>
                            )}
                          </div>
                          <h4 className="mb-1 font-semibold">{episode.title}</h4>
                          {episode.description && (
                            <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
                              {episode.description}
                            </p>
                          )}
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              className="flex-1"
                              onClick={() => navigate(`/watch/${episode.id}`)}
                            >
                              <Play className="mr-1 h-3 w-3" />
                              Watch
                            </Button>
                            <Button size="sm" variant="outline">
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-border/40">
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                No episodes available yet
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AnimeDetail;
