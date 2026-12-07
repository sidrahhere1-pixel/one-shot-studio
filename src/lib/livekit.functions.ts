import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createLivekitToken } from "./livekit.server";

export const getCallToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const name = (context.claims as { user_metadata?: { display_name?: string } }).user_metadata?.display_name ?? "Me";
    return createLivekitToken(context.userId, name);
  });
