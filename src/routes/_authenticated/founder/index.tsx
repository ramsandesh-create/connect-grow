import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Plus, Eye, Lock, Globe, FileText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/founder/")({
  component: FounderDashboard,
  head: () => ({
    meta: [
      { title: "Founder pitches · Atrium" },
      { name: "description", content: "Manage, publish, and review access to your fundraising pitches on Atrium." },
      { property: "og:title", content: "Founder pitches · Atrium" },
      { property: "og:description", content: "Manage, publish, and review access to your fundraising pitches on Atrium." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

interface Pitch {
  id: string;
  title: string;
  description: string | null;
  access_level: string;
  created_at: string;
}

function FounderDashboard() {
  const { user } = useAuth();
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [viewCounts, setViewCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: vids } = await supabase
        .from("pitch_videos")
        .select("id, title, description, access_level, created_at")
        .eq("founder_id", user.id)
        .order("created_at", { ascending: false });

      const list = (vids ?? []) as Pitch[];
      setPitches(list);

      const counts: Record<string, number> = {};
      for (const p of list) {
        const { count } = await supabase
          .from("video_audit_logs")
          .select("*", { count: "exact", head: true })
          .eq("video_id", p.id);
        counts[p.id] = count ?? 0;
      }
      setViewCounts(counts);
      setLoading(false);
    })();
  }, [user]);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-10">
        <div>
          <p className="text-xs text-gold uppercase tracking-[0.3em] mb-2">Founder</p>
          <h1 className="font-display text-4xl">My pitches</h1>
        </div>
        <Link to="/founder/pitch/new">
          <Button className="bg-gold text-primary-foreground hover:bg-gold-soft">
            <Plus className="w-4 h-4 mr-2" />
            New pitch
          </Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : pitches.length === 0 ? (
        <div className="bg-surface border border-dashed border-border rounded-lg p-12 text-center">
          <FileText className="w-10 h-10 mx-auto text-gold/40 mb-4" />
          <h3 className="font-display text-xl mb-2">No pitches yet</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Upload your first pitch video to start being discovered.
          </p>
          <Link to="/founder/pitch/new">
            <Button className="bg-gold text-primary-foreground hover:bg-gold-soft">
              Create your first pitch
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {pitches.map((p) => (
            <Link
              key={p.id}
              to="/founder/pitch/$id"
              params={{ id: p.id }}
              className="bg-surface border border-border rounded-lg p-6 hover:border-gold/40 transition-colors flex justify-between items-start gap-4"
            >
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-2xl mb-1">{p.title}</h3>
                {p.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                )}
                <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    {p.access_level === "public" ? (
                      <Globe className="w-3 h-3" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    {p.access_level.replace("_", " ")}
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {viewCounts[p.id] ?? 0} views
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
