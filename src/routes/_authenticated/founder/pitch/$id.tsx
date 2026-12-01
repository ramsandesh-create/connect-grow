import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/founder/pitch/$id")({
  component: PitchDetail,
  head: () => ({
    meta: [
      { title: "Pitch details · Atrium" },
      { name: "description", content: "Review a published pitch, view activity, and track structured investor feedback." },
      { property: "og:title", content: "Pitch details · Atrium" },
      { property: "og:description", content: "Review a published pitch, view activity, and track structured investor feedback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

interface Pitch {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  access_level: string;
  founder_id: string;
}

function PitchDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const [pitch, setPitch] = useState<Pitch | null>(null);
  const [viewCount, setViewCount] = useState(0);
  const [topReasons, setTopReasons] = useState<string[] | null>(null);
  const [masked, setMasked] = useState(true);
  const [avgRating, setAvgRating] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("pitch_videos")
        .select("*")
        .eq("id", id)
        .single();
      setPitch(data as Pitch);

      const { count } = await supabase
        .from("video_audit_logs")
        .select("*", { count: "exact", head: true })
        .eq("video_id", id);
      setViewCount(count ?? 0);

      if ((count ?? 0) >= 5) {
        setMasked(false);
        const { data: fb } = await supabase
          .from("structured_feedback")
          .select("tags, rating")
          .eq("video_id", id);
        const tagCounts: Record<string, number> = {};
        let sum = 0;
        (fb ?? []).forEach((f) => {
          (f.tags as string[]).forEach((t) => {
            tagCounts[t] = (tagCounts[t] || 0) + 1;
          });
          sum += f.rating;
        });
        const top = Object.entries(tagCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([t]) => t);
        setTopReasons(top);
        if (fb && fb.length > 0) setAvgRating(Math.round(sum / fb.length));
      }
    })();
  }, [id]);

  if (!pitch) return <div className="p-10 text-muted-foreground">Loading…</div>;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <p className="text-xs text-gold uppercase tracking-[0.3em] mb-2">Pitch</p>
      <h1 className="font-display text-4xl mb-2">{pitch.title}</h1>
      {pitch.description && (
        <p className="text-muted-foreground mb-6">{pitch.description}</p>
      )}

      <div className="bg-surface border border-border rounded-lg p-6 mb-8">
        <div className="aspect-video bg-background border border-border rounded flex items-center justify-center text-sm text-muted-foreground">
          <a
            href={pitch.video_url}
            target="_blank"
            rel="noreferrer"
            className="text-gold hover:underline"
          >
            Open video ↗
          </a>
        </div>
      </div>

      {pitch.founder_id === user?.id && (
        <div className="bg-surface border border-border rounded-lg p-6">
          <h2 className="font-display text-2xl mb-4">Insights</h2>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Stat label="Unique views" value={viewCount.toString()} />
            <Stat
              label="Avg rating"
              value={avgRating !== null ? `${avgRating}/100` : "—"}
            />
          </div>

          <div className="hairline mb-6" />

          <h3 className="text-xs text-gold uppercase tracking-[0.2em] mb-3">
            Top reasons (aggregated)
          </h3>
          {masked ? (
            <p className="text-sm text-muted-foreground italic">
              Aggregated insights unlock at 5 unique views. Currently: {viewCount}/5.
            </p>
          ) : topReasons && topReasons.length > 0 ? (
            <ul className="space-y-2">
              {topReasons.map((r) => (
                <li
                  key={r}
                  className="text-sm px-3 py-2 bg-background rounded border border-border"
                >
                  {r}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No structured feedback yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-background border border-border rounded p-4">
      <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className="font-display text-3xl text-gold">{value}</div>
    </div>
  );
}
