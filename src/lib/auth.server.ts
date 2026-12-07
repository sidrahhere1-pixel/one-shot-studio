import { ACCOUNTS } from "./accounts";

// Creates the fixed account on first use so sign-in always works.
export async function ensureFixedAccount(name: string, password: string) {
  const account = ACCOUNTS.find((a) => a.name === name);
  if (!account || password !== "290624") return { ok: false };
  // The typed code is checked here; the stored password is a longer derived one,
  // because the sign-in service rejects short common passwords.
  const authPassword = `JustUs-${account.name}-${password}-forever`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.auth.admin.createUser({
    email: account.email,
    password: authPassword,
    email_confirm: true,
    user_metadata: { display_name: account.name },
  });
  if (error && !/already|registered|exists/i.test(error.message)) {
    console.error("ensureFixedAccount", error.message);
  }
  return { ok: true, email: account.email, authPassword };
}
