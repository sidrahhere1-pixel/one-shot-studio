<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Sign-in uses two fixed accounts (src/lib/accounts.ts); accounts are created server-side on first sign-in. Why: the app is for exactly two people.
- LiveKit tokens are minted only in src/lib/livekit.server.ts behind requireSupabaseAuth. Why: keep the API secret server-side.
- Empty folders hold a .gitkeep so they survive in git until filled.
- Chat, helper replies and call notices (ring, decline, end) are all rows in public.messages, told apart by `kind`; ringing is derived from the latest call notice. Why: one live feed keeps both phones in sync without a second signalling channel.
- Model calls live only in src/lib/companion.server.ts; the coin toss is drawn on the server, not by the model. Why: keep the key server-side and the toss fair.
- Colors, gradients and fonts are tokens in src/styles.css (single dark "dusk" theme); components use no raw color classes.
