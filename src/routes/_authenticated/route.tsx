import { createFileRoute, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { supabase, isDatabaseConfigured } from "@/integrations/supabase/client";
import { initializeCompany, getCompanyId } from "@/lib/company-context";
import { fetchPipelineLeads, pipelineQueryKey } from "@/hooks/use-pipeline-leads";
import { routeWithoutWorkspace } from "@/lib/onboarding";
import { AppShell } from "@/components/AppShell";
import { PageLoader } from "@/components/auth/page-loader";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    if (!isDatabaseConfigured) throw redirect({ to: "/auth" });
    // The session stored in this browser, not a round trip to the auth server on every load. The
    // database checks the token on each request, so a revoked account still reads nothing.
    const { data: stored, error } = await supabase.auth.getSession();
    const data = { user: stored.session?.user ?? null };
    if (error || !data.user) throw redirect({ to: "/auth" });
    const previousCompany = getCompanyId();
    const selectedCompany = await initializeCompany(supabase, data.user.id);
    if (previousCompany !== selectedCompany?.id) context.queryClient.clear();
    // Start reading the leads now, while the shell renders, instead of after the page mounts.
    if (selectedCompany) void context.queryClient.prefetchQuery({ queryKey: pipelineQueryKey, queryFn: fetchPipelineLeads });
    if (!selectedCompany) {
      const fullName = (data.user.user_metadata?.["full_name"] as string | undefined) ?? null;
      await supabase
        .from("profiles")
        .upsert(
          { id: data.user.id, email: data.user.email ?? null, full_name: fullName },
          { onConflict: "id", ignoreDuplicates: true },
        );
      // Someone who signed themselves up has no workspace because they have
      // not finished making one, not because an administrator has yet to say
      // yes. Filing an access request for them would put a founder in their
      // own approval queue, so the request is written only on the path that
      // asks for one.
      const destination = routeWithoutWorkspace(data.user);
      if (destination === "/onboarding/company") throw redirect({ to: destination });
      if (data.user.email) {
        const { data: existingRequest } = await supabase
          .from("account_requests")
          .select("id")
          .eq("user_id", data.user.id)
          .maybeSingle();
        if (!existingRequest) {
          await supabase.from("account_requests").insert({
            user_id: data.user.id,
            email: data.user.email,
            full_name: fullName,
          });
        }
      }
      throw redirect({ to: destination });
    }
    return { user: data.user, company: selectedCompany };
  },
  component: CompanyLayout,
  // The splash while the session and the company load, shown at once so no half-drawn shell flashes.
  pendingMs: 0,
  pendingComponent: () => <PageLoader label="Opening your workspace" />,
  errorComponent: LoadFailed,
});

function LoadFailed({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <PageLoader
      error="Your workspace could not be opened."
      actions={
        <button
          type="button"
          className="c-button primary"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Retry
        </button>
      }
    />
  );
}

function CompanyLayout() {
  const { company } = Route.useRouteContext();
  return (
    <AppShell key={company.id}>
      <Outlet />
    </AppShell>
  );
}
