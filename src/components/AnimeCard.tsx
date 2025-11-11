import { Link } from "react-router-dom";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play } from "lucide-react";

interface AnimeCardProps {
  id: string;
  title: string;
  description?: string;
  coverImageUrl?: string;
  totalEpisodes: number;
  status: string;
}

export const AnimeCard = ({ 
  id, 
  title, 
  description, 
  coverImageUrl, 
  totalEpisodes,
  status 
}: AnimeCardProps) => {
  return (
    <Link to={`/anime/${id}`}>
      <Card className="group overflow-hidden border-border/40 bg-card transition-all hover:scale-105 hover:shadow-[0_0_30px_hsl(280_90%_65%/0.3)]">
        <div className="relative aspect-[3/4] overflow-hidden">
          {coverImageUrl ? (
            <img
              src={coverImageUrl}
              alt={title}
              className="h-full w-full object-cover transition-transform group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
              <Play className="h-16 w-16 text-muted-foreground" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <CardContent className="p-4">
          <h3 className="line-clamp-1 text-lg font-bold">{title}</h3>
          {description && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </CardContent>
        <CardFooter className="flex items-center justify-between px-4 pb-4">
          <Badge variant="secondary">{totalEpisodes} Episodes</Badge>
          <Badge 
            variant={status === "completed" ? "default" : "outline"}
            className="capitalize"
          >
            {status}
          </Badge>
        </CardFooter>
      </Card>
    </Link>
  );
};
