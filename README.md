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

## Phase 2 — Blog Studio

- Email registration and sign-in use Supabase magic links against the existing KiKi Auth project. `shouldCreateUser: true` allows a first-time visitor to create the shared Hrmnx identity; existing Hrmnx identities continue to sign in with the same email.
- Yukou profiles reuse the signed-in `auth.users.id`; usernames are unique and stored in `yukou_profiles`.
- First-time creators can start with one of six templates or choose a blank HTML/CSS/JavaScript website. Both paths create a private draft home page.
- Blog Studio includes a template editor, source-code editor, and isolated live preview before publishing.
- The public homepage presents a Discover feed and a “You might like...” section, with a custom SVG icon set and responsive black-outline/offset-shadow styling.
- Branded authentication email templates and deliverability setup notes are in [email-templates](email-templates/) and [email delivery docs](docs/email-delivery.md).
- Publishing is a separate, explicit action. Public pages are only exposed after the owner chooses to publish.
- The browser uses the project's publishable key only; no service-role key is present in the frontend.
- Add the deployed Yukou origin to Supabase Auth's allowed redirect URLs before testing magic-link sign-in.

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


## Platform branding administration

- Yukou's own header logo and browser favicon are managed separately from each blog's branding.
- Apply `20261219170000_yukou_platform_branding.sql` in the shared Supabase project's SQL Editor.
- To grant the first platform administrator, find the account's Auth user UUID in **Authentication → Users**, then run:
  `insert into public.yukou_platform_admins (user_id) values ('YOUR-AUTH-USER-UUID');`
- Once that membership is added, sign in to Yukou and open **Settings** in the top navigation. The platform branding panel uploads the logo and favicon to the public `website-assets` bucket.
- The admin membership table and its RLS policies control who can change platform branding; ordinary blog owners cannot edit these platform-wide settings.


## Creative studios

Yukou now includes the first OC Studio workspace for creating private/public universes and character profiles, linking characters to universes, and recording character relationships. Blog Studio includes post drafts and publishing alongside the existing homepage editor. Four additional original visual templates are available: Field Notes, Tiny Museum, Night Library, and Postcard Club.
