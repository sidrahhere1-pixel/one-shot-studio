import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { COMPANION_MODES } from "./companion";
import { runCompanion } from "./companion.server";

export const askCompanion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ mode: z.enum(COMPANION_MODES), question: z.string().trim().max(500).optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const name =
      (context.claims as { user_metadata?: { display_name?: string } }).user_metadata?.display_name ?? "Someone";
    return runCompanion(context.supabase, context.userId, name, data.mode, data.question);
  });
