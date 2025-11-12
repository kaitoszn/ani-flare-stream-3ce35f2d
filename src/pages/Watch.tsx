import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

interface Episode {
  id: string;
  episode_number: number;
  title: string;
  description: string | null;
  video_url: string | null;
  duration_minutes: number | null;
  season_id: string;
}

interface Season {
  anime_id: string;
  season_number: number;
  title: string;
}

interface Anime {
  id: string;
  title: string;
}

const Watch = () => {
  const { episodeId } = useParams();
  const navigate = useNavigate();
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [anime, setAnime] = useState<Anime | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
    if (episodeId) {
      fetchEpisodeDetails();
    }
  }, [episodeId]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchEpisodeDetails = async () => {
    if (!episodeId) return;

    const { data: episodeData, error: episodeError } = await supabase
      .from("episodes")
      .select("*")
      .eq("id", episodeId)
      .single();

    if (episodeError || !episodeData) {
      toast.error("Episode not found");
      navigate("/browse");
      return;
    }

    setEpisode(episodeData);

    const { data: seasonData } = await supabase
      .from("seasons")
      .select("*, anime_id")
      .eq("id", episodeData.season_id)
      .single();

    if (seasonData) {
      setSeason(seasonData);

      const { data: animeData } = await supabase
        .from("anime")
        .select("id, title")
        .eq("id", seasonData.anime_id)
        .single();

      if (animeData) {
        setAnime(animeData);
      }
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-96 rounded-lg bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!episode || !anime) return null;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8">
        <Button
          variant="ghost"
          onClick={() => navigate(`/anime/${anime.id}`)}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to {anime.title}
        </Button>

        <Card className="mb-4 border-border/40">
          <CardContent className="p-0">
            {episode.video_url ? (
              <video
                controls
                className="aspect-video w-full rounded-t-lg"
                src={episode.video_url}
              >
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded-t-lg bg-muted">
                <p className="text-muted-foreground">No video available</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {season && (
              <>
                <span>Season {season.season_number}</span>
                <span>•</span>
              </>
            )}
            <span>Episode {episode.episode_number}</span>
            {episode.duration_minutes && (
              <>
                <span>•</span>
                <span>{episode.duration_minutes}m</span>
              </>
            )}
          </div>
          <h1 className="text-3xl font-bold">{episode.title}</h1>
          {episode.description && (
            <p className="text-muted-foreground">{episode.description}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Watch;
