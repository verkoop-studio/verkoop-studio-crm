import { handleStudioAccountsRequest, studioAccountsMethodNotAllowed } from "@/lib/studio-accounts";
import { createFileRoute } from "@tanstack/react-router";

// Server-to-server account figures for Verkoop Studio's own admin page in
// Performance; no CORS, no redirects. Counts and company names only, and
// nothing about a person — see src/lib/studio-accounts.ts for the contract.
export const Route = createFileRoute("/api/integrations/studio/accounts")({
  server: {
    handlers: {
      GET: ({ request }) =>
        handleStudioAccountsRequest(request, {
          token: process.env["STUDIO_ACCOUNTS_TOKEN"],
          configured: Boolean(
            process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"],
          ),
          admin: async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin,
        }),
      // HEAD is answered by GET; every other method gets a JSON 405, never the app shell.
      ANY: () => studioAccountsMethodNotAllowed(),
    },
  },
});
