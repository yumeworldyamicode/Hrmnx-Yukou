# Yukou

Yukou is an Hrmnx creative blogging platform: a home for personal websites, stories, original characters, fictional universes, and Clear-powered playlists.

## Product decisions

- Hybrid product identity: a clean, modern platform with an independent-web spirit.
- Both traditional blog posts and fully custom website pages.
- Two creation modes: a visual builder and a code editor.
- Blog URLs use the path format `/@username`.
- Blog visibility: public, unlisted, and private.
- Comments enabled by default, with owner controls and moderation.
- Clear integration for playlists, including songs imported into Clear.
- Nemawashi is the intended account/authentication integration, using the existing shared KiKi Supabase Auth identities.

## Phase 1 status

- Responsive frontend shell and navigation are in the repository.
- The Yukou core database schema is applied to the existing KiKi Supabase project.
- Dedicated `yukou_*` tables and RLS policies are in place for profiles, templates, blogs, pages, posts, and comments.
- Six starter templates are seeded.
- See [Supabase setup](supabase/README.md) and [architecture](docs/architecture.md).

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
- Unlisted and private content is not publicly readable through the Data API; unlisted-link resolution still needs a trusted backend endpoint.
- Render user-authored code in an isolated environment, separate from the authenticated application origin.
- Keep unlisted content out of discovery and search indexes.
- Public embeds must respect Clear permissions.
