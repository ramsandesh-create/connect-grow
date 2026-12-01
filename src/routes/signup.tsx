import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/signup")({
  component: SignupPage,
  head: () => ({
    meta: [
      { title: "Request access · Atrium" },
      { name: "description", content: "Create your Atrium founder or investor account." },
      { property: "og:title", content: "Request access · Atrium" },
      { property: "og:description", content: "Create your Atrium founder or investor account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Role = "founder" | "investor";

function SignupPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("founder");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/onboarding`,
        data: { display_name: displayName, intended_role: role },
      },
    });

    if (error) {
      setLoading(false);
      toast.error(error.message);
      return;
    }

    // Assign role immediately if we have a user
    if (data.user) {
      await supabase.from("user_roles").insert({ user_id: data.user.id, role });
    }

    setLoading(false);

    if (data.session) {
      toast.success("Welcome to Atrium.");
      navigate({ to: "/onboarding" });
    } else {
      toast.success("Check your email to confirm your account.");
    }
  };

  const handleGoogle = async () => {
    // Store intended role for after redirect — handled by onboarding page if no role yet
    if (typeof window !== "undefined") {
      sessionStorage.setItem("atrium_intended_role", role);
    }
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/onboarding",
    });
    if (result.error) {
      toast.error("Google sign-in failed.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/onboarding" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="font-display text-4xl">Request access</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Choose your side of the table.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-6">
            <RolePick
              active={role === "founder"}
              onClick={() => setRole("founder")}
              title="Founder"
              sub="I'm raising"
            />
            <RolePick
              active={role === "investor"}
              onClick={() => setRole("investor")}
              title="Investor"
              sub="I'm deploying capital"
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 bg-surface border border-border rounded-lg p-8">
            <div>
              <Label htmlFor="name" className="text-xs uppercase tracking-wider text-muted-foreground">
                Your name
              </Label>
              <Input
                id="name"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-2 bg-background border-border"
              />
            </div>
            <div>
              <Label htmlFor="email" className="text-xs uppercase tracking-wider text-muted-foreground">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 bg-background border-border"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-xs uppercase tracking-wider text-muted-foreground">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 bg-background border-border"
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-gold text-primary-foreground hover:bg-gold-soft"
            >
              {loading ? "Creating account…" : "Create account"}
            </Button>

            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="bg-surface px-2 text-muted-foreground">or</span>
              </div>
            </div>

            <Button
              type="button"
              onClick={handleGoogle}
              variant="outline"
              className="w-full border-border hover:border-gold/40 hover:bg-background"
            >
              Continue with Google as {role}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already a member?{" "}
            <Link to="/login" className="text-gold hover:text-gold-soft">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function RolePick({
  active,
  onClick,
  title,
  sub,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "p-4 rounded-lg border text-left transition-all",
        active
          ? "border-gold bg-gold/5 shadow-[var(--shadow-gold)]"
          : "border-border bg-surface hover:border-gold/30"
      )}
    >
      <div className="font-display text-xl">{title}</div>
      <div className="text-xs text-muted-foreground mt-1">{sub}</div>
    </button>
  );
}
