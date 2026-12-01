import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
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
import { SECTORS, STAGES } from "@/lib/matching";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  component: OnboardingPage,
  head: () => ({
    meta: [
      { title: "Set up your profile · Atrium" },
      { name: "description", content: "Choose founder or investor and complete the profile that powers your Atrium account." },
      { property: "og:title", content: "Set up your profile · Atrium" },
      { property: "og:description", content: "Choose founder or investor and complete the profile that powers your Atrium account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function OnboardingPage() {
  const { user, role, refreshRole, loading } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<"role" | "profile">(role ? "profile" : "role");
  const [pendingRole, setPendingRole] = useState<"founder" | "investor">("founder");

  useEffect(() => {
    if (role) setStep("profile");
    // If google-signed-up user has intended role in sessionStorage, auto-apply
    if (!role && !loading && user) {
      const intended =
        typeof window !== "undefined"
          ? (sessionStorage.getItem("atrium_intended_role") as "founder" | "investor" | null)
          : null;
      if (intended) {
        setPendingRole(intended);
      }
    }
  }, [role, loading, user]);

  const handlePickRole = async () => {
    if (!user) return;
    const { error } = await supabase
      .from("user_roles")
      .insert({ user_id: user.id, role: pendingRole });
    if (error) {
      toast.error(error.message);
      return;
    }
    if (typeof window !== "undefined") sessionStorage.removeItem("atrium_intended_role");
    await refreshRole();
    setStep("profile");
  };

  if (loading) {
    return <div className="p-10 text-muted-foreground">Loading…</div>;
  }

  if (step === "role") {
    return (
      <div className="max-w-xl mx-auto px-6 py-16">
        <h1 className="font-display text-4xl mb-2">Pick your side</h1>
        <p className="text-muted-foreground mb-8">
          You can only choose once for now. Pick the seat that fits.
        </p>
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            onClick={() => setPendingRole("founder")}
            className={cn(
              "p-6 rounded-lg border text-left transition-all",
              pendingRole === "founder"
                ? "border-gold bg-gold/5 shadow-[var(--shadow-gold)]"
                : "border-border bg-surface hover:border-gold/30"
            )}
          >
            <div className="font-display text-2xl">Founder</div>
            <div className="text-xs text-muted-foreground mt-1">I'm raising</div>
          </button>
          <button
            onClick={() => setPendingRole("investor")}
            className={cn(
              "p-6 rounded-lg border text-left transition-all",
              pendingRole === "investor"
                ? "border-gold bg-gold/5 shadow-[var(--shadow-gold)]"
                : "border-border bg-surface hover:border-gold/30"
            )}
          >
            <div className="font-display text-2xl">Investor</div>
            <div className="text-xs text-muted-foreground mt-1">I'm deploying capital</div>
          </button>
        </div>
        <Button
          onClick={handlePickRole}
          className="w-full bg-gold text-primary-foreground hover:bg-gold-soft"
        >
          Continue
        </Button>
      </div>
    );
  }

  return role === "founder" ? (
    <FounderProfileForm onDone={() => navigate({ to: "/founder" })} />
  ) : (
    <InvestorProfileForm onDone={() => navigate({ to: "/investor" })} />
  );
}

function FounderProfileForm({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const [companyName, setCompanyName] = useState("");
  const [sector, setSector] = useState(SECTORS[0]);
  const [stage, setStage] = useState(STAGES[0]);
  const [askAmount, setAskAmount] = useState("500000");
  const [minCheckSize, setMinCheckSize] = useState("25000");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const { error } = await supabase.from("founder_profiles").upsert(
      {
        user_id: user.id,
        company_name: companyName,
        sector,
        stage,
        ask_amount: Number(askAmount),
        min_check_size: Number(minCheckSize),
        bio,
      },
      { onConflict: "user_id" }
    );
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Profile saved.");
    onDone();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl mx-auto px-6 py-16 space-y-6"
    >
      <div>
        <h1 className="font-display text-4xl">Your company</h1>
        <p className="text-muted-foreground mt-2">
          This is what investors see first. Keep it sharp.
        </p>
      </div>

      <div className="bg-surface border border-border rounded-lg p-6 space-y-5">
        <Field label="Company name">
          <Input
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="bg-background border-border"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Sector">
            <Select value={sector} onValueChange={setSector}>
              <SelectTrigger className="bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SECTORS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Stage">
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger className="bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAGES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Total ask (USD)">
            <Input
              required
              type="number"
              min="0"
              value={askAmount}
              onChange={(e) => setAskAmount(e.target.value)}
              className="bg-background border-border"
            />
          </Field>
          <Field label="Min check size (USD)">
            <Input
              type="number"
              min="0"
              value={minCheckSize}
              onChange={(e) => setMinCheckSize(e.target.value)}
              className="bg-background border-border"
            />
          </Field>
        </div>
        <Field label="One-line bio">
          <Textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            placeholder="What does your company do?"
            className="bg-background border-border"
          />
        </Field>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gold text-primary-foreground hover:bg-gold-soft"
      >
        {loading ? "Saving…" : "Save and continue"}
      </Button>
    </form>
  );
}

function InvestorProfileForm({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const [firmName, setFirmName] = useState("");
  const [ticketMin, setTicketMin] = useState("25000");
  const [ticketMax, setTicketMax] = useState("500000");
  const [stagesFocus, setStagesFocus] = useState<string[]>(["Pre-seed", "Seed"]);
  const [sectorsFocus, setSectorsFocus] = useState<string[]>(["SaaS", "AI/ML"]);
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleArr = (arr: string[], v: string, set: (a: string[]) => void) => {
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const { error } = await supabase.from("investor_profiles").upsert(
      {
        user_id: user.id,
        firm_name: firmName,
        ticket_size_min: Number(ticketMin),
        ticket_size_max: Number(ticketMax),
        stages_focus: stagesFocus,
        sectors_focus: sectorsFocus,
        bio,
      },
      { onConflict: "user_id" }
    );
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Profile saved.");
    onDone();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-xl mx-auto px-6 py-16 space-y-6"
    >
      <div>
        <h1 className="font-display text-4xl">Your fund</h1>
        <p className="text-muted-foreground mt-2">
          We use this to rank founders that fit your thesis.
        </p>
      </div>

      <div className="bg-surface border border-border rounded-lg p-6 space-y-5">
        <Field label="Firm / fund name">
          <Input
            required
            value={firmName}
            onChange={(e) => setFirmName(e.target.value)}
            className="bg-background border-border"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Min check (USD)">
            <Input
              required
              type="number"
              min="0"
              value={ticketMin}
              onChange={(e) => setTicketMin(e.target.value)}
              className="bg-background border-border"
            />
          </Field>
          <Field label="Max check (USD)">
            <Input
              required
              type="number"
              min="0"
              value={ticketMax}
              onChange={(e) => setTicketMax(e.target.value)}
              className="bg-background border-border"
            />
          </Field>
        </div>
        <Field label="Stages">
          <div className="flex flex-wrap gap-2">
            {STAGES.map((s) => (
              <Chip
                key={s}
                active={stagesFocus.includes(s)}
                onClick={() => toggleArr(stagesFocus, s, setStagesFocus)}
              >
                {s}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="Sectors">
          <div className="flex flex-wrap gap-2">
            {SECTORS.map((s) => (
              <Chip
                key={s}
                active={sectorsFocus.includes(s)}
                onClick={() => toggleArr(sectorsFocus, s, setSectorsFocus)}
              >
                {s}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="Thesis (one line)">
          <Textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            className="bg-background border-border"
          />
        </Field>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gold text-primary-foreground hover:bg-gold-soft"
      >
        {loading ? "Saving…" : "Save and continue"}
      </Button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-full text-xs border transition-all",
        active
          ? "bg-gold/10 border-gold text-gold-soft"
          : "bg-background border-border text-muted-foreground hover:border-gold/30"
      )}
    >
      {children}
    </button>
  );
}
