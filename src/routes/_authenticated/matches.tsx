import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { sendInterest } from "@/lib/match.functions";
import { CheckCircle2, Heart } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/matches")({
  component: MatchesPage,
  head: () => ({
    meta: [
      { title: "Matches · Atrium" },
      { name: "description", content: "Review mutual matches, incoming interest, and signals sent from your Atrium account." },
      { property: "og:title", content: "Matches · Atrium" },
      { property: "og:description", content: "Review mutual matches, incoming interest, and signals sent from your Atrium account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

interface Signal {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: string;
  updated_at: string;
}

function MatchesPage() {
  const { user, role } = useAuth();
  const [signals, setSignals] = useState<Signal[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const sendInt = useServerFn(sendInterest);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("match_signals")
      .select("id, sender_id, receiver_id, status, updated_at")
      .order("updated_at", { ascending: false });
    const list = (data ?? []) as Signal[];
    setSignals(list);

    const otherIds = Array.from(
      new Set(list.map((s) => (s.sender_id === user.id ? s.receiver_id : s.sender_id)))
    );
    if (otherIds.length > 0) {
      const lookup: Record<string, string> = {};
      const { data: founders } = await supabase
        .from("founder_profiles")
        .select("user_id, company_name")
        .in("user_id", otherIds);
      (founders ?? []).forEach((f) => (lookup[f.user_id] = f.company_name));
      const { data: investors } = await supabase
        .from("investor_profiles")
        .select("user_id, firm_name")
        .in("user_id", otherIds);
      (investors ?? []).forEach((i) => {
        if (!lookup[i.user_id]) lookup[i.user_id] = i.firm_name;
      });
      setNames(lookup);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleAccept = async (otherId: string) => {
    try {
      await sendInt({ data: { receiverId: otherId } });
      toast.success("Mutual interest!");
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (!user) return null;

  const mutual = signals.filter((s) => s.status === "mutual_interest");
  const incoming = signals.filter(
    (s) => s.status === "pending" && s.receiver_id === user.id
  );
  const outgoing = signals.filter(
    (s) => s.status === "pending" && s.sender_id === user.id
  );

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="mb-10">
        <p className="text-xs text-gold uppercase tracking-[0.3em] mb-2">Matches</p>
        <h1 className="font-display text-4xl">Your room</h1>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : (
        <div className="space-y-10">
          <Section title="Mutual matches" empty="No mutual matches yet.">
            {mutual.map((s) => {
              const otherId = s.sender_id === user.id ? s.receiver_id : s.sender_id;
              return (
                <Row key={s.id} name={names[otherId] ?? "—"} otherId={otherId} role={role}>
                  <div className="flex items-center gap-2 text-gold-soft text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    Mutual
                  </div>
                </Row>
              );
            })}
          </Section>

          <Section title="Incoming interest" empty="No one has signaled interest yet.">
            {incoming.map((s) => (
              <Row key={s.id} name={names[s.sender_id] ?? "—"} otherId={s.sender_id} role={role}>
                <Button
                  size="sm"
                  onClick={() => handleAccept(s.sender_id)}
                  className="bg-gold text-primary-foreground hover:bg-gold-soft"
                >
                  <Heart className="w-3.5 h-3.5 mr-2" />
                  Match back
                </Button>
              </Row>
            ))}
          </Section>

          <Section title="Sent" empty="You haven't expressed interest yet.">
            {outgoing.map((s) => (
              <Row
                key={s.id}
                name={names[s.receiver_id] ?? "—"}
                otherId={s.receiver_id}
                role={role}
              >
                <span className="text-xs text-muted-foreground">Pending</span>
              </Row>
            ))}
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode;
}) {
  const arr = Array.isArray(children) ? children : [children];
  const hasContent = arr.some((c) => c);
  return (
    <div>
      <h2 className="font-display text-2xl mb-3">{title}</h2>
      {hasContent && arr.length > 0 ? (
        <div className="space-y-2">{children}</div>
      ) : (
        <p className="text-sm text-muted-foreground italic">{empty}</p>
      )}
    </div>
  );
}

function Row({
  name,
  otherId,
  role,
  children,
}: {
  name: string;
  otherId: string;
  role: string | null;
  children: React.ReactNode;
}) {
  const linkTo = role === "investor" ? "/investor/founder/$id" : null;
  return (
    <div className="bg-surface border border-border rounded-lg p-4 flex items-center justify-between">
      <div>
        {linkTo ? (
          <Link
            to={linkTo}
            params={{ id: otherId }}
            className="font-display text-xl hover:text-gold transition-colors"
          >
            {name}
          </Link>
        ) : (
          <span className="font-display text-xl">{name}</span>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}
