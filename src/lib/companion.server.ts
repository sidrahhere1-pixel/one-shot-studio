import { GatewayError, PaymentRequiredError, streamResponse } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { coinSide, HELPER_NAME, type CompanionMode } from "./companion";

const INSTRUCTIONS = `You are ${HELPER_NAME}, a warm, playful helper inside a private chat used only by a couple, Priyanshu and Sidrah. They talk on voice calls and ask you for small things. Keep every answer short (under 90 words), kind and tasteful, in plain text with no markdown. Never repeat something from the "already used" list.`;

const PROMPTS: Record<Exclude<CompanionMode, "toss" | "ask">, { title: string; prompt: string }> = {
  truth: { title: "Truth", prompt: "Give one thoughtful truth question for a couple to answer to each other. Just the question." },
  dare: { title: "Dare", prompt: "Give one sweet, harmless dare a couple can do while on a voice call. Just the dare." },
  date: { title: "Date idea", prompt: "Suggest one date idea that works for a couple, with a one-line reason and a version they can do over a call if apart." },
};

type Result = { ok: true } | { ok: false; error: string };

export async function runCompanion(
  supabase: SupabaseClient<Database>,
  userId: string,
  name: string,
  mode: CompanionMode,
  question: string | undefined,
): Promise<Result> {
  let body: string;
  if (mode === "toss") {
    const n = crypto.getRandomValues(new Uint8Array(1))[0] ?? 0;
    body = `Coin toss for ${name}\n🪙 ${coinSide(n)}!`;
  } else {
    const { data: recent } = await supabase
      .from("messages")
      .select("body")
      .eq("kind", "ai")
      .order("created_at", { ascending: false })
      .limit(12);
    const used = (recent ?? []).map((r) => `- ${r.body.replace(/\n/g, " ")}`).join("\n");
    const spec = mode === "ask" ? { title: `${name} asked`, prompt: question ?? "" } : PROMPTS[mode];
    if (!spec.prompt.trim()) return { ok: false, error: "Type a question first" };
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6.1-sol",
        instructions: INSTRUCTIONS,
        input: `${spec.prompt}\n\nAsked by: ${name}\n\nAlready used:\n${used || "(nothing yet)"}`,
      });
      let text = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") text += event.delta;
      }
      if (!text.trim()) return { ok: false, error: `${HELPER_NAME} had nothing to say, try again` };
      body = `${spec.title}\n${text.trim()}`;
    } catch (err) {
      if (err instanceof GatewayError) console.error("companion gateway error", err.code, err.ids);
      else console.error("companion error", err);
      if (err instanceof PaymentRequiredError) return { ok: false, error: `${HELPER_NAME} is out of credits right now` };
      return { ok: false, error: `${HELPER_NAME} couldn't answer, try again` };
    }
  }
  const { error } = await supabase
    .from("messages")
    .insert({ sender_id: userId, sender_name: name, kind: "ai", body: body.slice(0, 4000) });
  if (error) {
    console.error("companion insert failed", error.message);
    return { ok: false, error: "Couldn't post the answer" };
  }
  return { ok: true };
}
