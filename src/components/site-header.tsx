import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-border/50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="inline-block w-2 h-2 rounded-full bg-gold group-hover:shadow-[0_0_12px] group-hover:shadow-gold/60 transition-shadow" />
          <span className="font-display text-xl tracking-wide">
            Atrium<span className="text-gold">.</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          {user ? (
            <>
              {role === "founder" && (
                <Link
                  to="/founder"
                  className="px-3 py-2 text-muted-foreground hover:text-gold transition-colors"
                  activeProps={{ className: "px-3 py-2 text-gold" }}
                >
                  My pitches
                </Link>
              )}
              {role === "investor" && (
                <Link
                  to="/investor"
                  className="px-3 py-2 text-muted-foreground hover:text-gold transition-colors"
                  activeProps={{ className: "px-3 py-2 text-gold" }}
                >
                  Discover
                </Link>
              )}
              <Link
                to="/matches"
                className="px-3 py-2 text-muted-foreground hover:text-gold transition-colors"
                activeProps={{ className: "px-3 py-2 text-gold" }}
              >
                Matches
              </Link>
              <Link
                to="/settings"
                className="px-3 py-2 text-muted-foreground hover:text-gold transition-colors"
                activeProps={{ className: "px-3 py-2 text-gold" }}
              >
                Settings
              </Link>
              <Button
                onClick={handleSignOut}
                variant="ghost"
                size="sm"
                className="ml-2 text-muted-foreground hover:text-foreground"
              >
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign in
              </Link>
              <Link to="/signup">
                <Button
                  size="sm"
                  className="bg-gold text-primary-foreground hover:bg-gold-soft ml-2"
                >
                  Request access
                </Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
