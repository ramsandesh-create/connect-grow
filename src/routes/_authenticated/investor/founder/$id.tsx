import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { sendInterest } from "@/lib/match.functions";
import { logVideoView } from "@/lib/video.functions";
import { cn } from "@/lib/utils";
import { Heart, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/investor/founder/$id")({
  component: FounderDetail,
  head: () => ({
    meta: [
      { title: "Founder profile · Atrium" },
      { name: "description", content: "Review a founder's company profile and pitches, then signal mutual interest on Atrium." },
      { property: "og:title", content: "Founder profile · Atrium" },
      { property: "og:description", content: "Review a founder's company profile and pitches, then signal mutual interest on Atrium." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const FEEDBACK_TAGS = [
  "Strong team",
  "Big market",
  "Unclear traction",
  "Too early stage",
  "Wrong sector",
  "Check size mismatch",
  "Compelling product",
  "Vague metrics",
];

interface Founder {
  user_id: string;
  company_name: string;
  sector: string;
  stage: string;
  ask_amount: number;
  bio: string | null;
}
interface Pitch {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  access_level: string;
}

function FounderDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const [founder, setFounder] = useState<Founder | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [matchStatus, setMatchStatus] = useState<string | null>(null);
  const [activePitch, setActivePitch] = useState<Pitch | null>(null);
  const [watermark, setWatermark] = useState<string | null>(null);

  const logView = useServerFn(logVideoView);
  const sendInt = useServerFn(sendInterest);

  useEffect(() => {
    (async () => {
      const { data: f } = await supabase
        .from("founder_profiles")
        .select("*")
        .eq("user_id", id)
        .maybeSingle();
      setFounder(f as Founder);

      const { data: vids } = await supabase
        .from("pitch_videos")
        .select("id, title, description, video_url, access_level")
        .eq("founder_id", id)
        .order("created_at", { ascending: false });
      setPitches((vids ?? []) as Pitch[]);

      if (user) {
        const { data: m } = await supabase
          .from("match_signals")
          .select("status")
          .or(
            `and(sender_id.eq.${user.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${user.id})`
          )
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (m) setMatchStatus(m.status);
      }
    })();
  }, [id, user]);

  const handleInterest = async () => {
    try {
      const r = await sendInt({ data: { receiverId: id } });
      setMatchStatus(r.status);
      toast.success(
        r.status === "mutual_interest" ? "Mutual interest! 🎉" : "Interest signaled."
      );
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleWatch = async (pitch: Pitch) => {
    setActivePitch(pitch);
    try {
      const r = await logView({ data: { videoId: pitch.id } });
      if (r.ok) setWatermark(r.watermark);
    } catch (e) {
      console.error(e);
    }
  };

  if (!founder) return <div className="p-10 text-muted-foreground">Loading…</div>;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="flex justify-between items-start gap-4 mb-8">
        <div>
          <p className="text-xs text-gold uppercase tracking-[0.3em] mb-2">Founder</p>
          <h1 className="font-display text-4xl">{founder.company_name}</h1>
          <div className="flex flex-wrap gap-2 mt-3 text-xs">
            <span className="px-2 py-0.5 bg-surface border border-border rounded">
              {founder.sector}
            </span>
            <span className="px-2 py-0.5 bg-surface border border-border rounded">
              {founder.stage}
            </span>
            <span className="px-2 py-0.5 bg-surface border border-border rounded">
              Ask ${Number(founder.ask_amount).toLocaleString()}
            </span>
          </div>
        </div>
        <Button
          onClick={handleInterest}
          disabled={matchStatus === "mutual_interest"}
          className={cn(
            matchStatus === "mutual_interest"
              ? "bg-gold/20 text-gold-soft border border-gold/40"
              : matchStatus === "pending"
                ? "bg-surface border border-gold/40 text-gold-soft"
                : "bg-gold text-primary-foreground hover:bg-gold-soft"
          )}
        >
          {matchStatus === "mutual_interest" ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Mutual match
            </>
          ) : matchStatus === "pending" ? (
            "Interest sent"
          ) : (
            <>
              <Heart className="w-4 h-4 mr-2" />
              Express interest
            </>
          )}
        </Button>
      </div>

      {founder.bio && (
        <p className="text-muted-foreground mb-10 leading-relaxed">{founder.bio}</p>
      )}

      <h2 className="font-display text-2xl mb-4">Pitches</h2>
      <div className="space-y-3">
        {pitches.length === 0 && (
          <p className="text-sm text-muted-foreground">No pitches published yet.</p>
        )}
        {pitches.map((p) => (
          <div key={p.id} className="bg-surface border border-border rounded-lg p-5">
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <h3 className="font-display text-xl">{p.title}</h3>
                {p.description && (
                  <p className="text-sm text-muted-foreground mt-1">{p.description}</p>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleWatch(p)}
                className="border-border hover:border-gold/40"
              >
                Watch
              </Button>
            </div>

            {activePitch?.id === p.id && (
              <div className="mt-4 pt-4 border-t border-border space-y-4">
                <div className="aspect-video bg-background border border-border rounded relative overflow-hidden">
                  <iframe
                    src={p.video_url}
                    className="w-full h-full"
                    allow="autoplay; encrypted-media"
                    allowFullScreen
                    title={p.title}
                  />
                  {watermark && (
                    <div className="absolute bottom-2 right-2 text-[10px] text-gold/70 bg-background/80 px-2 py-1 rounded font-mono">
                      {watermark}
                    </div>
                  )}
                </div>
                <FeedbackForm videoId={p.id} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeedbackForm({ videoId }: { videoId: string }) {
  const { user } = useAuth();
  const [tags, setTags] = useState<string[]>([]);
  const [rating, setRating] = useState(70);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const toggle = (t: string) =>
    setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (tags.length === 0) {
      toast.error("Pick at least one tag.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("structured_feedback").upsert(
      {
        video_id: videoId,
        reviewer_id: user.id,
        tags,
        rating,
        comment,
      },
      { onConflict: "video_id,reviewer_id" }
    );
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Feedback recorded.");
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <p className="text-sm text-gold-soft">
        Thank you — your feedback helps this founder, even without a match.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
          What stood out?
        </div>
        <div className="flex flex-wrap gap-2">
          {FEEDBACK_TAGS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => toggle(t)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs border transition-all",
                tags.includes(t)
                  ? "bg-gold/10 border-gold text-gold-soft"
                  : "bg-background border-border text-muted-foreground hover:border-gold/30"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between mb-2">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Overall rating
          </span>
          <span className="text-sm text-gold">{rating}/100</span>
        </div>
        <Slider
          value={[rating]}
          onValueChange={(v) => setRating(v[0])}
          max={100}
          step={5}
        />
      </div>

      <Textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Private comment (optional)"
        rows={2}
        className="bg-background border-border"
      />

      <Button
        type="submit"
        disabled={loading}
        size="sm"
        className="bg-gold text-primary-foreground hover:bg-gold-soft"
      >
        {loading ? "Saving…" : "Submit feedback"}
      </Button>
    </form>
  );
}
