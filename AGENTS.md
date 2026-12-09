<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep image conversion in the self-contained ImageConverter tool, using browser canvas only in event handlers; images must not be uploaded for basic conversion.
- Fetch direct image URLs in the browser with omitted credentials and bounded downloads; explain blocked-host fallback rather than proxying arbitrary URLs through the server.
- Each tool keeps its rules in a plain .ts file beside its component (resize.ts, vcard.ts, smartLinks.ts) with a test next to it; components only render and call them, so the rules stay testable without a browser.
- New tools that work on images reuse ImageConverter/conversion.ts for file checks and decoding, and save files through tools/download.ts, so limits and phone download behaviour stay the same everywhere.
- The homepage's right column starts at SECOND_COLUMN_STARTS_AT in MarketingToolsPage.tsx; place a new tool before or after it rather than hard-coding slice counts.
