import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardRedirect,
});

function DashboardRedirect() {
  const { role, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!role) {
      navigate({ to: "/onboarding" });
      return;
    }
    if (role === "founder") navigate({ to: "/founder" });
    else if (role === "investor") navigate({ to: "/investor" });
    else navigate({ to: "/" });
  }, [role, loading, navigate]);

  return (
    <div className="p-10 text-muted-foreground">Redirecting…</div>
  );
}
