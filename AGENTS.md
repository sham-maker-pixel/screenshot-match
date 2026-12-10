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

## App architecture
- Keep the study flow on the public index route with session state in React; no accounts. Study history lives in browser localStorage (src/lib/study-history.ts) because the app has no sign-in.
- The UI calls same-origin NDJSON streaming server routes (explain, analyze, extras for diagram + check-ins, read-notes for image uploads); call Gemini 3.5 Flash once through the user's Google Gemini connector, without a timeout or automatic inference retries.
- Validate feedback with the shared Zod schema before displaying it; reuse its summary and flashcards without a third AI call.
- Browser speech APIs are isolated in the study hook and initialized after mount; stop recording and narration on step changes.
- Keep study-language validation, AI language instructions, and speech locale selection in the shared language module; save language per history entry with an English default so older sessions still open correctly.
