import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Eye, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  component: LandingPage,
  head: () => ({
    meta: [
      { title: "Atrium — Where founders and capital meet" },
      {
        name: "description",
        content:
          "A curated room for founders and investors. Pitch on your terms, match by mutual interest, get structured feedback that helps you raise.",
      },
      { property: "og:title", content: "Atrium — Where founders and capital meet" },
      {
        property: "og:description",
        content: "A curated fundraising room with controlled pitch access and mutual-interest matching.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] rounded-full opacity-[0.07] blur-3xl"
            style={{ background: "var(--gradient-gold)" }}
          />
        </div>

        <div className="relative max-w-5xl mx-auto px-6 pt-24 pb-32 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/30 bg-gold/5 text-xs text-gold-soft uppercase tracking-[0.2em] mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
            Invite-only · Q2 2026 cohort
          </div>

          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl leading-[1.05] text-foreground">
            Where founders and
            <br />
            <span className="gradient-gold-text italic">capital</span> meet.
          </h1>

          <p className="mt-8 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A curated room for serious raises. Pitch on your terms. Match only on mutual
            interest. Receive structured feedback instead of silence.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/signup">
              <Button
                size="lg"
                className="bg-gold text-primary-foreground hover:bg-gold-soft shadow-[var(--shadow-gold)] h-12 px-8 text-base"
              >
                Request access
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button
                size="lg"
                variant="outline"
                className="border-border hover:border-gold/40 hover:bg-surface h-12 px-8 text-base"
              >
                Sign in
              </Button>
            </Link>
          </div>
        </div>

        <div className="hairline max-w-4xl mx-auto" />
      </section>

      {/* PILLARS */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs text-gold uppercase tracking-[0.3em] mb-4">The three pillars</p>
            <h2 className="font-display text-4xl md:text-5xl">
              Designed for the deal, not the algorithm.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-px bg-border/30">
            <Pillar
              icon={<Shield className="w-5 h-5" />}
              kicker="Stream Guard"
              title="Your pitch, your terms."
              body="Tiered access — public, investor-only, NDA-protected. Every view is watermarked and logged with IP and timestamp."
            />
            <Pillar
              icon={<Sparkles className="w-5 h-5" />}
              kicker="Mutual interest"
              title="Both sides opt in."
              body="No cold outreach. A founder–investor channel only opens after both parties express interest. Quality over quantity, by design."
            />
            <Pillar
              icon={<Eye className="w-5 h-5" />}
              kicker="Anti-ghosting"
              title="Feedback you can use."
              body="Structured tag-based feedback aggregates after five views. You'll always know the top reasons — never just silence."
            />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-24 px-6 bg-surface/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs text-gold uppercase tracking-[0.3em] mb-4">How it works</p>
            <h2 className="font-display text-4xl md:text-5xl">Three steps to a warm intro.</h2>
          </div>

          <ol className="space-y-px bg-border/30">
            <Step
              n="01"
              title="Build your profile."
              body="Founders share stage, ask, and a pitch video. Investors share ticket size, stage and sector focus."
            />
            <Step
              n="02"
              title="Discover and signal."
              body="Investors browse the curated feed, ranked by match score. Express interest in a single tap."
            />
            <Step
              n="03"
              title="Match and connect."
              body="When interest is mutual, the channel opens. Otherwise — structured feedback explains why."
            />
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="py-32 px-6 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-display text-4xl md:text-5xl leading-tight">
            Raising should feel like a
            <br />
            <span className="gradient-gold-text italic">conversation</span>, not a cold call.
          </h2>
          <div className="mt-10">
            <Link to="/signup">
              <Button
                size="lg"
                className="bg-gold text-primary-foreground hover:bg-gold-soft shadow-[var(--shadow-gold)] h-12 px-8 text-base"
              >
                Request your invite
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-10 px-6 text-center text-xs text-muted-foreground">
        <span className="font-display text-base text-foreground">
          Atrium<span className="text-gold">.</span>
        </span>
        <p className="mt-2">© 2026 Atrium · Curated fundraising</p>
      </footer>
    </div>
  );
}

function Pillar({
  icon,
  kicker,
  title,
  body,
}: {
  icon: React.ReactNode;
  kicker: string;
  title: string;
  body: string;
}) {
  return (
    <div className="bg-background p-10 hover:bg-surface/50 transition-colors">
      <div className="w-10 h-10 rounded-full border border-gold/30 flex items-center justify-center text-gold mb-6">
        {icon}
      </div>
      <p className="text-xs text-gold uppercase tracking-[0.2em] mb-3">{kicker}</p>
      <h3 className="font-display text-2xl mb-3">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <li className="bg-background p-10 flex flex-col md:flex-row gap-8 items-start">
      <span className="font-display text-5xl text-gold/40 shrink-0 w-20">{n}</span>
      <div>
        <h3 className="font-display text-2xl mb-2">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{body}</p>
      </div>
    </li>
  );
}
