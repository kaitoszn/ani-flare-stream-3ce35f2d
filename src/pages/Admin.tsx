import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Upload, Film, Tv, List, Pencil, Trash2 } from "lucide-react";

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Anime form state
  const [animeTitle, setAnimeTitle] = useState("");
  const [animeDescription, setAnimeDescription] = useState("");
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [bannerImageFile, setBannerImageFile] = useState<File | null>(null);
  
  // Season form state
  const [selectedAnimeId, setSelectedAnimeId] = useState("");
  const [seasonNumber, setSeasonNumber] = useState("");
  const [seasonTitle, setSeasonTitle] = useState("");
  const [seasonDescription, setSeasonDescription] = useState("");
  
  // Episode form state
  const [selectedSeasonId, setSelectedSeasonId] = useState("");
  const [episodeNumber, setEpisodeNumber] = useState("");
  const [episodeTitle, setEpisodeTitle] = useState("");
  const [episodeDescription, setEpisodeDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [durationMinutes, setDurationMinutes] = useState("");

  const [animeList, setAnimeList] = useState<any[]>([]);
  const [seasonsList, setSeasonsList] = useState<any[]>([]);
  const [episodesList, setEpisodesList] = useState<any[]>([]);
  
  // Edit episode state
  const [editingEpisode, setEditingEpisode] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editVideoFile, setEditVideoFile] = useState<File | null>(null);

  useEffect(() => {
    checkAdminAccess();
    fetchAnime();
  }, []);

  useEffect(() => {
    if (selectedSeasonId) {
      fetchEpisodes(selectedSeasonId);
    }
  }, [selectedSeasonId]);

  const checkAdminAccess = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth");
      return;
    }

    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .eq("role", "admin")
      .maybeSingle();
    
    if (!data) {
      toast.error("Access denied. Admin only.");
      navigate("/");
      return;
    }

    setIsAdmin(true);
  };

  const fetchAnime = async () => {
    const { data } = await supabase
      .from("anime")
      .select("*")
      .order("title", { ascending: true });
    
    if (data) {
      setAnimeList(data);
    }
  };

  const fetchSeasons = async (animeId: string) => {
    const { data } = await supabase
      .from("seasons")
      .select("*")
      .eq("anime_id", animeId)
      .order("season_number", { ascending: true });
    
    if (data) {
      setSeasonsList(data);
    }
  };

  const fetchEpisodes = async (seasonId: string) => {
    const { data } = await supabase
      .from("episodes")
      .select("*, seasons(title, season_number, anime_id)")
      .eq("season_id", seasonId)
      .order("episode_number", { ascending: true });
    
    if (data) {
      setEpisodesList(data);
    }
  };

  const uploadImage = async (file: File, bucket: string, folder: string) => {
    const fileExt = file.name.split(".").pop();
    const filePath = `${folder}/${Date.now()}.${fileExt}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const createAnime = async () => {
    if (!animeTitle.trim()) {
      toast.error("Please enter anime title");
      return;
    }

    setLoading(true);
    try {
      let coverUrl = null;
      let bannerUrl = null;

      if (coverImageFile) {
        coverUrl = await uploadImage(coverImageFile, "anime-images", "covers");
      }

      if (bannerImageFile) {
        bannerUrl = await uploadImage(bannerImageFile, "anime-images", "banners");
      }

      const { error } = await supabase.from("anime").insert({
        title: animeTitle,
        description: animeDescription || null,
        cover_image_url: coverUrl,
        banner_image_url: bannerUrl,
      });

      if (error) throw error;

      toast.success("Anime created successfully");
      setAnimeTitle("");
      setAnimeDescription("");
      setCoverImageFile(null);
      setBannerImageFile(null);
      fetchAnime();
    } catch (error) {
      toast.error("Error creating anime");
    } finally {
      setLoading(false);
    }
  };

  const createSeason = async () => {
    if (!selectedAnimeId || !seasonNumber || !seasonTitle) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("seasons").insert({
        anime_id: selectedAnimeId,
        season_number: parseInt(seasonNumber),
        title: seasonTitle,
        description: seasonDescription || null,
      });

      if (error) throw error;

      toast.success("Season created successfully");
      setSeasonNumber("");
      setSeasonTitle("");
      setSeasonDescription("");
    } catch (error) {
      toast.error("Error creating season");
    } finally {
      setLoading(false);
    }
  };

  const createEpisode = async () => {
    if (!selectedSeasonId || !episodeNumber || !episodeTitle || !videoFile) {
      toast.error("Please fill in all required fields and select a video");
      return;
    }

    setLoading(true);
    try {
      const videoUrl = await uploadImage(videoFile, "anime-videos", "episodes");

      const { error } = await supabase.from("episodes").insert({
        season_id: selectedSeasonId,
        episode_number: parseInt(episodeNumber),
        title: episodeTitle,
        description: episodeDescription || null,
        video_url: videoUrl,
        duration_minutes: durationMinutes ? parseInt(durationMinutes) : null,
      });

      if (error) throw error;

      toast.success("Episode created successfully");
      setEpisodeNumber("");
      setEpisodeTitle("");
      setEpisodeDescription("");
      setVideoFile(null);
      setDurationMinutes("");
      if (selectedSeasonId) {
        fetchEpisodes(selectedSeasonId);
      }
    } catch (error: any) {
      toast.error(error.message || "Error creating episode");
    } finally {
      setLoading(false);
    }
  };

  const updateEpisode = async () => {
    if (!editingEpisode) return;

    setLoading(true);
    try {
      let videoUrl = editingEpisode.video_url;

      if (editVideoFile) {
        videoUrl = await uploadImage(editVideoFile, "anime-videos", "episodes");
      }

      const { error } = await supabase
        .from("episodes")
        .update({
          episode_number: editingEpisode.episode_number,
          title: editingEpisode.title,
          description: editingEpisode.description,
          video_url: videoUrl,
          duration_minutes: editingEpisode.duration_minutes,
        })
        .eq("id", editingEpisode.id);

      if (error) throw error;

      toast.success("Episode updated successfully");
      setEditDialogOpen(false);
      setEditingEpisode(null);
      setEditVideoFile(null);
      fetchEpisodes(selectedSeasonId);
    } catch (error: any) {
      toast.error(error.message || "Error updating episode");
    } finally {
      setLoading(false);
    }
  };

  const deleteEpisode = async (episodeId: string) => {
    if (!confirm("Are you sure you want to delete this episode?")) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from("episodes")
        .delete()
        .eq("id", episodeId);

      if (error) throw error;

      toast.success("Episode deleted successfully");
      fetchEpisodes(selectedSeasonId);
    } catch (error: any) {
      toast.error(error.message || "Error deleting episode");
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p>Checking admin access...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Manage anime content and episodes
          </p>
        </div>

        <Tabs defaultValue="anime" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="anime">
              <Film className="mr-2 h-4 w-4" />
              Create Anime
            </TabsTrigger>
            <TabsTrigger value="season">
              <Tv className="mr-2 h-4 w-4" />
              Add Season
            </TabsTrigger>
            <TabsTrigger value="episode">
              <Upload className="mr-2 h-4 w-4" />
              Upload Episode
            </TabsTrigger>
            <TabsTrigger value="manage">
              <List className="mr-2 h-4 w-4" />
              Manage Episodes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="anime">
            <Card className="border-border/40">
              <CardHeader>
                <CardTitle>Create New Anime</CardTitle>
                <CardDescription>
                  Add a new anime series to the platform
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="anime-title">Title *</Label>
                  <Input
                    id="anime-title"
                    value={animeTitle}
                    onChange={(e) => setAnimeTitle(e.target.value)}
                    placeholder="Enter anime title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="anime-description">Description</Label>
                  <Textarea
                    id="anime-description"
                    value={animeDescription}
                    onChange={(e) => setAnimeDescription(e.target.value)}
                    placeholder="Enter anime description"
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cover-image">Cover Image</Label>
                  <Input
                    id="cover-image"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setCoverImageFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="banner-image">Banner Image</Label>
                  <Input
                    id="banner-image"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setBannerImageFile(e.target.files?.[0] || null)}
                  />
                </div>
                <Button onClick={createAnime} disabled={loading}>
                  {loading ? "Creating..." : "Create Anime"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="season">
            <Card className="border-border/40">
              <CardHeader>
                <CardTitle>Add New Season</CardTitle>
                <CardDescription>
                  Add a new season to an existing anime
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="select-anime">Select Anime *</Label>
                  <select
                    id="select-anime"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={selectedAnimeId}
                    onChange={(e) => {
                      setSelectedAnimeId(e.target.value);
                      fetchSeasons(e.target.value);
                    }}
                  >
                    <option value="">Select an anime</option>
                    {animeList.map((anime) => (
                      <option key={anime.id} value={anime.id}>
                        {anime.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="season-number">Season Number *</Label>
                  <Input
                    id="season-number"
                    type="number"
                    value={seasonNumber}
                    onChange={(e) => setSeasonNumber(e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="season-title">Season Title *</Label>
                  <Input
                    id="season-title"
                    value={seasonTitle}
                    onChange={(e) => setSeasonTitle(e.target.value)}
                    placeholder="Enter season title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="season-description">Description</Label>
                  <Textarea
                    id="season-description"
                    value={seasonDescription}
                    onChange={(e) => setSeasonDescription(e.target.value)}
                    placeholder="Enter season description"
                  />
                </div>
                <Button onClick={createSeason} disabled={loading}>
                  {loading ? "Creating..." : "Create Season"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="episode">
            <Card className="border-border/40">
              <CardHeader>
                <CardTitle>Upload New Episode</CardTitle>
                <CardDescription>
                  Upload a new episode video to a season
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="select-anime-episode">Select Anime *</Label>
                  <select
                    id="select-anime-episode"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={selectedAnimeId}
                    onChange={(e) => {
                      setSelectedAnimeId(e.target.value);
                      fetchSeasons(e.target.value);
                      setSelectedSeasonId("");
                    }}
                  >
                    <option value="">Select an anime</option>
                    {animeList.map((anime) => (
                      <option key={anime.id} value={anime.id}>
                        {anime.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="select-season">Select Season *</Label>
                  <select
                    id="select-season"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={selectedSeasonId}
                    onChange={(e) => setSelectedSeasonId(e.target.value)}
                    disabled={!selectedAnimeId}
                  >
                    <option value="">Select a season</option>
                    {seasonsList.map((season) => (
                      <option key={season.id} value={season.id}>
                        Season {season.season_number}: {season.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="episode-number">Episode Number *</Label>
                  <Input
                    id="episode-number"
                    type="number"
                    value={episodeNumber}
                    onChange={(e) => setEpisodeNumber(e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="episode-title">Episode Title *</Label>
                  <Input
                    id="episode-title"
                    value={episodeTitle}
                    onChange={(e) => setEpisodeTitle(e.target.value)}
                    placeholder="Enter episode title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="episode-description">Description</Label>
                  <Textarea
                    id="episode-description"
                    value={episodeDescription}
                    onChange={(e) => setEpisodeDescription(e.target.value)}
                    placeholder="Enter episode description"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    placeholder="24"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="video-file">Video File (MP4) *</Label>
                  <Input
                    id="video-file"
                    type="file"
                    accept="video/mp4"
                    onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  />
                </div>
                <Button onClick={createEpisode} disabled={loading}>
                  {loading ? "Uploading..." : "Upload Episode"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="manage">
            <Card className="border-border/40">
              <CardHeader>
                <CardTitle>Manage Episodes</CardTitle>
                <CardDescription>
                  View, edit, and delete episodes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="manage-anime">Select Anime</Label>
                  <select
                    id="manage-anime"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={selectedAnimeId}
                    onChange={(e) => {
                      setSelectedAnimeId(e.target.value);
                      fetchSeasons(e.target.value);
                      setSelectedSeasonId("");
                      setEpisodesList([]);
                    }}
                  >
                    <option value="">Select an anime</option>
                    {animeList.map((anime) => (
                      <option key={anime.id} value={anime.id}>
                        {anime.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manage-season">Select Season</Label>
                  <select
                    id="manage-season"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={selectedSeasonId}
                    onChange={(e) => setSelectedSeasonId(e.target.value)}
                    disabled={!selectedAnimeId}
                  >
                    <option value="">Select a season</option>
                    {seasonsList.map((season) => (
                      <option key={season.id} value={season.id}>
                        Season {season.season_number}: {season.title}
                      </option>
                    ))}
                  </select>
                </div>

                {episodesList.length > 0 && (
                  <div className="rounded-md border border-border/40 mt-6">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Episode #</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {episodesList.map((episode) => (
                          <TableRow key={episode.id}>
                            <TableCell className="font-medium">
                              {episode.episode_number}
                            </TableCell>
                            <TableCell>{episode.title}</TableCell>
                            <TableCell>
                              {episode.duration_minutes ? `${episode.duration_minutes} min` : "N/A"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setEditingEpisode(episode);
                                    setEditDialogOpen(true);
                                  }}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteEpisode(episode.id)}
                                  disabled={loading}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {selectedSeasonId && episodesList.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    No episodes found for this season
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Episode</DialogTitle>
              <DialogDescription>
                Update episode details or replace the video file
              </DialogDescription>
            </DialogHeader>
            {editingEpisode && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-episode-number">Episode Number</Label>
                  <Input
                    id="edit-episode-number"
                    type="number"
                    value={editingEpisode.episode_number}
                    onChange={(e) =>
                      setEditingEpisode({
                        ...editingEpisode,
                        episode_number: parseInt(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-episode-title">Title</Label>
                  <Input
                    id="edit-episode-title"
                    value={editingEpisode.title}
                    onChange={(e) =>
                      setEditingEpisode({
                        ...editingEpisode,
                        title: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-episode-description">Description</Label>
                  <Textarea
                    id="edit-episode-description"
                    value={editingEpisode.description || ""}
                    onChange={(e) =>
                      setEditingEpisode({
                        ...editingEpisode,
                        description: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-duration">Duration (minutes)</Label>
                  <Input
                    id="edit-duration"
                    type="number"
                    value={editingEpisode.duration_minutes || ""}
                    onChange={(e) =>
                      setEditingEpisode({
                        ...editingEpisode,
                        duration_minutes: e.target.value ? parseInt(e.target.value) : null,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-video-file">
                    Replace Video File (MP4)
                  </Label>
                  <Input
                    id="edit-video-file"
                    type="file"
                    accept="video/mp4"
                    onChange={(e) => setEditVideoFile(e.target.files?.[0] || null)}
                  />
                  {!editVideoFile && (
                    <p className="text-sm text-muted-foreground">
                      Leave empty to keep the current video
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditDialogOpen(false);
                      setEditingEpisode(null);
                      setEditVideoFile(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={updateEpisode} disabled={loading}>
                    {loading ? "Updating..." : "Update Episode"}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default Admin;
