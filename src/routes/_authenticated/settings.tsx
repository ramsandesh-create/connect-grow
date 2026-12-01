import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/settings")({
  component: Settings,
  head: () => ({
    meta: [
      { title: "Account settings · Atrium" },
      { name: "description", content: "Review your Atrium account email and role, and update your profile." },
      { property: "og:title", content: "Account settings · Atrium" },
      { property: "og:description", content: "Review your Atrium account email and role, and update your profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function Settings() {
  const { user, role } = useAuth();
  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <p className="text-xs text-gold uppercase tracking-[0.3em] mb-2">Settings</p>
      <h1 className="font-display text-4xl mb-8">Account</h1>
      <div className="bg-surface border border-border rounded-lg p-6 space-y-4">
        <Row label="Email" value={user?.email ?? "—"} />
        <Row label="Role" value={role ?? "—"} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Need to update your profile?{" "}
        <Link to="/onboarding" className="text-gold hover:text-gold-soft">
          Edit profile
        </Link>
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-border last:border-0">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="text-sm">{value}</span>
    </div>
  );
}
