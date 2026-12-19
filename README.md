# Yukou

Yukou is an Hrmnx creative blogging platform: a home for personal websites, stories, original characters, fictional universes, and Clear-powered playlists.

## Product decisions

- Hybrid product identity: a clean, modern platform with an independent-web spirit.
- Both traditional blog posts and fully custom website pages.
- Two creation modes: a visual builder and a code editor.
- Blog URLs use the path format `/@username`.
- Blog visibility: public, unlisted, and private.
- Comments enabled by default, with owner controls planned.
- Clear integration for playlists, including songs imported into Clear.
- Nemawashi is the intended account/authentication integration.

## Phase 1

This repository is being bootstrapped with a static frontend shell and implementation documentation. No production Supabase project, OAuth credentials, or secrets are committed. The only Supabase project currently visible to the connected workspace is named `KiKi`; it is not being modified for Yukou without explicit confirmation.

## Local preview

Open `index.html` directly in a browser, or serve the repository with any static HTTP server.

## Planned areas

- Discover: public blog discovery.
- Blog Studio: templates, visual editor, code editor, publishing.
- OC Studio: characters, relationships, and universes.
- Stories: chapters, lore, and timelines.
- Playlists: Clear references and embedded players.
- Settings: account, privacy, and blog configuration.

## Security principles

- Never put Supabase secret/service-role keys in browser code.
- Enforce ownership and visibility in database policies, not only in the UI.
- Render user-authored code in an isolated origin/sandbox, separate from the authenticated Yukou app.
- Keep unlisted content out of discovery and search indexes.
- Treat imported audio and Clear playback as governed by Clear's own permissions and policies.
