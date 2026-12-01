import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { calculateMatchScore } from "@/lib/matching";
import { MatchScore } from "@/components/match-score";

export const Route = createFileRoute("/_authenticated/investor/")({
  component: InvestorDiscover,
  head: () => ({
    meta: [
      { title: "Discover founders · Atrium" },
      { name: "description", content: "Browse founder profiles ranked against your investment focus and check size." },
      { property: "og:title", content: "Discover founders · Atrium" },
      { property: "og:description", content: "Browse founder profiles ranked against your investment focus and check size." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

interface Founder {
  user_id: string;
  company_name: string;
  sector: string;
  stage: string;
  ask_amount: number;
  bio: string | null;
}

function InvestorDiscover() {
  const { user } = useAuth();
  const [founders, setFounders] = useState<(Founder & { score: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: me } = await supabase
        .from("investor_profiles")
        .select("ticket_size_min, ticket_size_max, stages_focus, sectors_focus")
        .eq("user_id", user.id)
        .maybeSingle();

      const { data: rows } = await supabase
        .from("founder_profiles")
        .select("user_id, company_name, sector, stage, ask_amount, bio");

      const list = (rows ?? []) as Founder[];

      const ranked = list
        .map((f) => ({
          ...f,
          score: me
            ? calculateMatchScore(
                {
                  stage: f.stage,
                  askAmount: Number(f.ask_amount),
                  sector: f.sector,
                },
                {
                  stagesFocus: me.stages_focus as string[],
                  ticketSizeMin: Number(me.ticket_size_min),
                  ticketSizeMax: Number(me.ticket_size_max),
                  sectorsFocus: me.sectors_focus as string[],
                }
              )
            : 0,
        }))
        .sort((a, b) => b.score - a.score);

      setFounders(ranked);
      setLoading(false);
    })();
  }, [user]);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="mb-10">
        <p className="text-xs text-gold uppercase tracking-[0.3em] mb-2">Investor</p>
        <h1 className="font-display text-4xl">Discover</h1>
        <p className="text-muted-foreground mt-2">
          Ranked by fit with your thesis.
        </p>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : founders.length === 0 ? (
        <p className="text-muted-foreground">No founders to show yet.</p>
      ) : (
        <div className="grid gap-3">
          {founders.map((f) => (
            <Link
              key={f.user_id}
              to="/investor/founder/$id"
              params={{ id: f.user_id }}
              className="bg-surface border border-border rounded-lg p-6 hover:border-gold/40 transition-colors flex items-center gap-6"
            >
              <MatchScore score={f.score} />
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-2xl">{f.company_name}</h3>
                <div className="flex flex-wrap gap-2 mt-2 text-xs">
                  <span className="px-2 py-0.5 bg-background border border-border rounded">
                    {f.sector}
                  </span>
                  <span className="px-2 py-0.5 bg-background border border-border rounded">
                    {f.stage}
                  </span>
                  <span className="px-2 py-0.5 bg-background border border-border rounded">
                    Ask ${Number(f.ask_amount).toLocaleString()}
                  </span>
                </div>
                {f.bio && (
                  <p className="text-sm text-muted-foreground mt-3 line-clamp-2">{f.bio}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
