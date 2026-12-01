import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/founder/pitch/new")({
  component: NewPitch,
  head: () => ({
    meta: [
      { title: "Publish a pitch · Atrium" },
      { name: "description", content: "Create a founder pitch with a video link and controlled investor access." },
      { property: "og:title", content: "Publish a pitch · Atrium" },
      { property: "og:description", content: "Create a founder pitch with a video link and controlled investor access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function NewPitch() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [accessLevel, setAccessLevel] = useState("public");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("pitch_videos")
      .insert({
        founder_id: user.id,
        title,
        description,
        video_url: videoUrl,
        access_level: accessLevel as "public" | "investor_only" | "nda_protected",
      })
      .select("id")
      .single();
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Pitch published.");
    navigate({ to: "/founder/pitch/$id", params: { id: data.id } });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto px-6 py-12 space-y-6">
      <div>
        <p className="text-xs text-gold uppercase tracking-[0.3em] mb-2">New pitch</p>
        <h1 className="font-display text-4xl">Tell your story</h1>
      </div>

      <div className="bg-surface border border-border rounded-lg p-6 space-y-5">
        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">Title</Label>
          <Input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-2 bg-background border-border"
          />
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Description
          </Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="mt-2 bg-background border-border"
          />
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Video URL (Loom, YouTube, Vimeo)
          </Label>
          <Input
            required
            type="url"
            placeholder="https://"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            className="mt-2 bg-background border-border"
          />
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Access level
          </Label>
          <Select value={accessLevel} onValueChange={setAccessLevel}>
            <SelectTrigger className="mt-2 bg-background border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="public">Public — anyone signed in</SelectItem>
              <SelectItem value="investor_only">Investor-only</SelectItem>
              <SelectItem value="nda_protected">NDA-protected (stub)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gold text-primary-foreground hover:bg-gold-soft"
      >
        {loading ? "Publishing…" : "Publish pitch"}
      </Button>
    </form>
  );
}
