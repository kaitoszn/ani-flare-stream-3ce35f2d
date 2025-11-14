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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Film, Tv, List, Pencil, Trash2, Plus } from "lucide-react";

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Data lists
  const [animeList, setAnimeList] = useState<any[]>([]);
  const [seasonsList, setSeasonsList] = useState<any[]>([]);
  const [episodesList, setEpisodesList] = useState<any[]>([]);
  const [filteredSeasons, setFilteredSeasons] = useState<any[]>([]);
  const [filteredEpisodes, setFilteredEpisodes] = useState<any[]>([]);
  
  // Editing states
  const [editingAnime, setEditingAnime] = useState<any>(null);
  const [editingSeason, setEditingSeason] = useState<any>(null);
  const [editingEpisode, setEditingEpisode] = useState<any>(null);
  const [animeDialogOpen, setAnimeDialogOpen] = useState(false);
  const [seasonDialogOpen, setSeasonDialogOpen] = useState(false);
  const [episodeDialogOpen, setEpisodeDialogOpen] = useState(false);
  
  // File states
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [bannerImageFile, setBannerImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  
  // Selected filters
  const [selectedAnimeForSeasons, setSelectedAnimeForSeasons] = useState("");
  const [selectedAnimeForEpisodes, setSelectedAnimeForEpisodes] = useState("");
  const [selectedSeasonForEpisodes, setSelectedSeasonForEpisodes] = useState("");

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchAnime();
      fetchAllSeasons();
      fetchAllEpisodes();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (selectedAnimeForSeasons) {
      const filtered = seasonsList.filter((s) => s.anime_id === selectedAnimeForSeasons);
      setFilteredSeasons(filtered);
    } else {
      setFilteredSeasons(seasonsList);
    }
  }, [selectedAnimeForSeasons, seasonsList]);

  useEffect(() => {
    if (selectedSeasonForEpisodes) {
      const filtered = episodesList.filter((e) => e.season_id === selectedSeasonForEpisodes);
      setFilteredEpisodes(filtered);
    } else if (selectedAnimeForEpisodes) {
      const seasonIds = seasonsList
        .filter((s) => s.anime_id === selectedAnimeForEpisodes)
        .map((s) => s.id);
      const filtered = episodesList.filter((e) => seasonIds.includes(e.season_id));
      setFilteredEpisodes(filtered);
    } else {
      setFilteredEpisodes(episodesList);
    }
  }, [selectedAnimeForEpisodes, selectedSeasonForEpisodes, episodesList, seasonsList]);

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

  const fetchAllSeasons = async () => {
    const { data } = await supabase
      .from("seasons")
      .select("*, anime:anime_id(title)")
      .order("season_number", { ascending: true });
    
    if (data) {
      setSeasonsList(data);
    }
  };

  const fetchAllEpisodes = async () => {
    const { data } = await supabase
      .from("episodes")
      .select("*, seasons(title, season_number, anime_id, anime:anime_id(title))")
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

  const openAnimeDialog = (anime: any = null) => {
    setEditingAnime(anime);
    setCoverImageFile(null);
    setBannerImageFile(null);
    setAnimeDialogOpen(true);
  };

  const openSeasonDialog = (season: any = null) => {
    setEditingSeason(season);
    setSeasonDialogOpen(true);
  };

  const openEpisodeDialog = (episode: any = null) => {
    setEditingEpisode(episode);
    setVideoFile(null);
    setEpisodeDialogOpen(true);
  };

  const saveAnime = async () => {
    if (!editingAnime?.title?.trim()) {
      toast.error("Please enter anime title");
      return;
    }

    setLoading(true);
    try {
      let coverUrl = editingAnime.cover_image_url;
      let bannerUrl = editingAnime.banner_image_url;

      if (coverImageFile) {
        coverUrl = await uploadImage(coverImageFile, "anime-images", "covers");
      }

      if (bannerImageFile) {
        bannerUrl = await uploadImage(bannerImageFile, "anime-images", "banners");
      }

      const animeData = {
        title: editingAnime.title,
        description: editingAnime.description || null,
        cover_image_url: coverUrl,
        banner_image_url: bannerUrl,
        status: editingAnime.status || 'ongoing',
      };

      if (editingAnime.id) {
        const { error } = await supabase
          .from("anime")
          .update(animeData)
          .eq("id", editingAnime.id);
        if (error) throw error;
        toast.success("Anime updated successfully");
      } else {
        const { error } = await supabase.from("anime").insert(animeData);
        if (error) throw error;
        toast.success("Anime created successfully");
      }

      setAnimeDialogOpen(false);
      fetchAnime();
    } catch (error) {
      toast.error("Error saving anime");
    } finally {
      setLoading(false);
    }
  };

  const deleteAnime = async (id: string) => {
    if (!confirm("Are you sure? This will delete all seasons and episodes for this anime.")) {
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("anime").delete().eq("id", id);
      if (error) throw error;
      toast.success("Anime deleted successfully");
      fetchAnime();
      fetchAllSeasons();
      fetchAllEpisodes();
    } catch (error) {
      toast.error("Error deleting anime");
    } finally {
      setLoading(false);
    }
  };

  const saveSeason = async () => {
    if (!editingSeason?.anime_id || !editingSeason?.season_number || !editingSeason?.title) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const seasonData = {
        anime_id: editingSeason.anime_id,
        season_number: parseInt(editingSeason.season_number),
        title: editingSeason.title,
        description: editingSeason.description || null,
      };

      if (editingSeason.id) {
        const { error } = await supabase
          .from("seasons")
          .update(seasonData)
          .eq("id", editingSeason.id);
        if (error) throw error;
        toast.success("Season updated successfully");
      } else {
        const { error } = await supabase.from("seasons").insert(seasonData);
        if (error) throw error;
        toast.success("Season created successfully");
      }

      setSeasonDialogOpen(false);
      fetchAllSeasons();
    } catch (error) {
      toast.error("Error saving season");
    } finally {
      setLoading(false);
    }
  };

  const deleteSeason = async (id: string) => {
    if (!confirm("Are you sure? This will delete all episodes in this season.")) {
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("seasons").delete().eq("id", id);
      if (error) throw error;
      toast.success("Season deleted successfully");
      fetchAllSeasons();
      fetchAllEpisodes();
    } catch (error) {
      toast.error("Error deleting season");
    } finally {
      setLoading(false);
    }
  };

  const saveEpisode = async () => {
    if (!editingEpisode?.season_id || !editingEpisode?.episode_number || !editingEpisode?.title) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!editingEpisode.id && !videoFile) {
      toast.error("Please select a video file");
      return;
    }

    setLoading(true);
    try {
      let videoUrl = editingEpisode.video_url;

      if (videoFile) {
        videoUrl = await uploadImage(videoFile, "anime-videos", "episodes");
      }

      const episodeData = {
        season_id: editingEpisode.season_id,
        episode_number: parseInt(editingEpisode.episode_number),
        title: editingEpisode.title,
        description: editingEpisode.description || null,
        video_url: videoUrl,
        duration_minutes: editingEpisode.duration_minutes ? parseInt(editingEpisode.duration_minutes) : null,
      };

      if (editingEpisode.id) {
        const { error } = await supabase
          .from("episodes")
          .update(episodeData)
          .eq("id", editingEpisode.id);
        if (error) throw error;
        toast.success("Episode updated successfully");
      } else {
        const { error } = await supabase.from("episodes").insert(episodeData);
        if (error) throw error;
        toast.success("Episode created successfully");
      }

      setEpisodeDialogOpen(false);
      fetchAllEpisodes();
    } catch (error: any) {
      toast.error(error.message || "Error saving episode");
    } finally {
      setLoading(false);
    }
  };

  const deleteEpisode = async (id: string) => {
    if (!confirm("Are you sure you want to delete this episode?")) {
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("episodes").delete().eq("id", id);
      if (error) throw error;
      toast.success("Episode deleted successfully");
      fetchAllEpisodes();
    } catch (error) {
      toast.error("Error deleting episode");
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage anime content, seasons, and episodes</p>
        </div>

        <Tabs defaultValue="anime" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="anime">
              <Film className="mr-2 h-4 w-4" />
              Anime
            </TabsTrigger>
            <TabsTrigger value="seasons">
              <Tv className="mr-2 h-4 w-4" />
              Seasons
            </TabsTrigger>
            <TabsTrigger value="episodes">
              <List className="mr-2 h-4 w-4" />
              Episodes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="anime">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Manage Anime</CardTitle>
                  <CardDescription>Create and manage anime series</CardDescription>
                </div>
                <Button onClick={() => openAnimeDialog()}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Anime
                </Button>
              </CardHeader>
              <CardContent>
                {animeList.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {animeList.map((anime) => (
                          <TableRow key={anime.id}>
                            <TableCell className="font-medium">{anime.title}</TableCell>
                            <TableCell>{anime.status || 'ongoing'}</TableCell>
                            <TableCell className="max-w-md truncate">
                              {anime.description || "N/A"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openAnimeDialog(anime)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteAnime(anime.id)}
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
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No anime found. Create your first anime series!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="seasons">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Manage Seasons</CardTitle>
                  <CardDescription>Create and manage anime seasons</CardDescription>
                </div>
                <Button onClick={() => openSeasonDialog({ anime_id: "" })}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Season
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Filter by Anime</Label>
                  <Select value={selectedAnimeForSeasons} onValueChange={setSelectedAnimeForSeasons}>
                    <SelectTrigger>
                      <SelectValue placeholder="All anime" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All anime</SelectItem>
                      {animeList.map((anime) => (
                        <SelectItem key={anime.id} value={anime.id}>
                          {anime.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {filteredSeasons.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Anime</TableHead>
                          <TableHead>Season #</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredSeasons.map((season) => (
                          <TableRow key={season.id}>
                            <TableCell>{season.anime?.title || "Unknown"}</TableCell>
                            <TableCell>{season.season_number}</TableCell>
                            <TableCell className="font-medium">{season.title}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openSeasonDialog(season)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteSeason(season.id)}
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
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No seasons found. Create your first season!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="episodes">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Manage Episodes</CardTitle>
                  <CardDescription>Create and manage episodes</CardDescription>
                </div>
                <Button onClick={() => openEpisodeDialog({ season_id: "" })}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Episode
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Filter by Anime</Label>
                    <Select value={selectedAnimeForEpisodes} onValueChange={(value) => {
                      setSelectedAnimeForEpisodes(value);
                      setSelectedSeasonForEpisodes("");
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="All anime" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All anime</SelectItem>
                        {animeList.map((anime) => (
                          <SelectItem key={anime.id} value={anime.id}>
                            {anime.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Filter by Season</Label>
                    <Select 
                      value={selectedSeasonForEpisodes} 
                      onValueChange={setSelectedSeasonForEpisodes}
                      disabled={!selectedAnimeForEpisodes || selectedAnimeForEpisodes === "all"}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All seasons" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All seasons</SelectItem>
                        {seasonsList
                          .filter((s) => !selectedAnimeForEpisodes || selectedAnimeForEpisodes === "all" || s.anime_id === selectedAnimeForEpisodes)
                          .map((season) => (
                            <SelectItem key={season.id} value={season.id}>
                              Season {season.season_number}: {season.title}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {filteredEpisodes.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Anime</TableHead>
                          <TableHead>Season</TableHead>
                          <TableHead>Episode #</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredEpisodes.map((episode) => (
                          <TableRow key={episode.id}>
                            <TableCell>{episode.seasons?.anime?.title || "Unknown"}</TableCell>
                            <TableCell>S{episode.seasons?.season_number || "?"}</TableCell>
                            <TableCell className="font-medium">{episode.episode_number}</TableCell>
                            <TableCell>{episode.title}</TableCell>
                            <TableCell>
                              {episode.duration_minutes ? `${episode.duration_minutes} min` : "N/A"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openEpisodeDialog(episode)}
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
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No episodes found. Create your first episode!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Anime Dialog */}
        <Dialog open={animeDialogOpen} onOpenChange={setAnimeDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingAnime?.id ? "Edit" : "Create"} Anime</DialogTitle>
              <DialogDescription>
                {editingAnime?.id ? "Update anime details" : "Add a new anime series"}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="anime-title">Title *</Label>
                <Input
                  id="anime-title"
                  value={editingAnime?.title || ""}
                  onChange={(e) =>
                    setEditingAnime({ ...editingAnime, title: e.target.value })
                  }
                  placeholder="Enter anime title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="anime-description">Description</Label>
                <Textarea
                  id="anime-description"
                  value={editingAnime?.description || ""}
                  onChange={(e) =>
                    setEditingAnime({ ...editingAnime, description: e.target.value })
                  }
                  placeholder="Enter anime description"
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="anime-status">Status</Label>
                <Select
                  value={editingAnime?.status || "ongoing"}
                  onValueChange={(value) =>
                    setEditingAnime({ ...editingAnime, status: value })
                  }
                >
                  <SelectTrigger id="anime-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ongoing">Ongoing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cover-image">Cover Image</Label>
                <Input
                  id="cover-image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCoverImageFile(e.target.files?.[0] || null)}
                />
                {editingAnime?.cover_image_url && !coverImageFile && (
                  <p className="text-sm text-muted-foreground">Current image will be kept</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="banner-image">Banner Image</Label>
                <Input
                  id="banner-image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setBannerImageFile(e.target.files?.[0] || null)}
                />
                {editingAnime?.banner_image_url && !bannerImageFile && (
                  <p className="text-sm text-muted-foreground">Current image will be kept</p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setAnimeDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveAnime} disabled={loading}>
                  {loading ? "Saving..." : editingAnime?.id ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Season Dialog */}
        <Dialog open={seasonDialogOpen} onOpenChange={setSeasonDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingSeason?.id ? "Edit" : "Create"} Season</DialogTitle>
              <DialogDescription>
                {editingSeason?.id ? "Update season details" : "Add a new season"}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="season-anime">Anime *</Label>
                <Select
                  value={editingSeason?.anime_id || ""}
                  onValueChange={(value) =>
                    setEditingSeason({ ...editingSeason, anime_id: value })
                  }
                >
                  <SelectTrigger id="season-anime">
                    <SelectValue placeholder="Select an anime" />
                  </SelectTrigger>
                  <SelectContent>
                    {animeList.map((anime) => (
                      <SelectItem key={anime.id} value={anime.id}>
                        {anime.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="season-number">Season Number *</Label>
                <Input
                  id="season-number"
                  type="number"
                  value={editingSeason?.season_number || ""}
                  onChange={(e) =>
                    setEditingSeason({ ...editingSeason, season_number: e.target.value })
                  }
                  placeholder="1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="season-title">Title *</Label>
                <Input
                  id="season-title"
                  value={editingSeason?.title || ""}
                  onChange={(e) =>
                    setEditingSeason({ ...editingSeason, title: e.target.value })
                  }
                  placeholder="Enter season title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="season-description">Description</Label>
                <Textarea
                  id="season-description"
                  value={editingSeason?.description || ""}
                  onChange={(e) =>
                    setEditingSeason({ ...editingSeason, description: e.target.value })
                  }
                  placeholder="Enter season description"
                  rows={4}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSeasonDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveSeason} disabled={loading}>
                  {loading ? "Saving..." : editingSeason?.id ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Episode Dialog */}
        <Dialog open={episodeDialogOpen} onOpenChange={setEpisodeDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingEpisode?.id ? "Edit" : "Create"} Episode</DialogTitle>
              <DialogDescription>
                {editingEpisode?.id ? "Update episode details" : "Add a new episode"}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="episode-season">Season *</Label>
                <Select
                  value={editingEpisode?.season_id || ""}
                  onValueChange={(value) =>
                    setEditingEpisode({ ...editingEpisode, season_id: value })
                  }
                >
                  <SelectTrigger id="episode-season">
                    <SelectValue placeholder="Select a season" />
                  </SelectTrigger>
                  <SelectContent>
                    {seasonsList.map((season) => (
                      <SelectItem key={season.id} value={season.id}>
                        {season.anime?.title || "Unknown"} - Season {season.season_number}: {season.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="episode-number">Episode Number *</Label>
                <Input
                  id="episode-number"
                  type="number"
                  value={editingEpisode?.episode_number || ""}
                  onChange={(e) =>
                    setEditingEpisode({ ...editingEpisode, episode_number: e.target.value })
                  }
                  placeholder="1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="episode-title">Title *</Label>
                <Input
                  id="episode-title"
                  value={editingEpisode?.title || ""}
                  onChange={(e) =>
                    setEditingEpisode({ ...editingEpisode, title: e.target.value })
                  }
                  placeholder="Enter episode title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="episode-description">Description</Label>
                <Textarea
                  id="episode-description"
                  value={editingEpisode?.description || ""}
                  onChange={(e) =>
                    setEditingEpisode({ ...editingEpisode, description: e.target.value })
                  }
                  placeholder="Enter episode description"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="episode-duration">Duration (minutes)</Label>
                <Input
                  id="episode-duration"
                  type="number"
                  value={editingEpisode?.duration_minutes || ""}
                  onChange={(e) =>
                    setEditingEpisode({ ...editingEpisode, duration_minutes: e.target.value })
                  }
                  placeholder="24"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="episode-video">
                  Video File (MP4) {!editingEpisode?.id && "*"}
                </Label>
                <Input
                  id="episode-video"
                  type="file"
                  accept="video/mp4"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                />
                {editingEpisode?.video_url && !videoFile && (
                  <p className="text-sm text-muted-foreground">Current video will be kept</p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEpisodeDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveEpisode} disabled={loading}>
                  {loading ? "Saving..." : editingEpisode?.id ? "Update" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default Admin;
