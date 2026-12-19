# Yukou application architecture

## Product contract

- A creator can publish both traditional posts and standalone custom pages.
- Each Yukou account has a unique username and a canonical blog path: `/@username`.
- Visibility states are `public`, `unlisted`, and `private`.
- Public blogs may appear in Discover. Unlisted and private blog content is not exposed through public Data API policies; unlisted-link resolution needs a trusted resolver before it can be advertised as available.
- Comments are enabled by default. New comments enter moderation as pending; blog owners can approve or reject them.
- A blog can use the Visual Builder or Code Editor. Both share publishing and asset services.
- Discovery Theme and Website Theme are independent settings.

## Application areas

1. Home and account dashboard
2. Discover feed
3. Blog Studio
4. OC Studio and universes
5. Stories and lore
6. Clear playlists
7. Template library
8. Account and privacy settings

## Shared backend

Yukou uses the existing Hrmnx KiKi Supabase project and its Supabase Auth identities. Yukou-specific tables use the `yukou_` prefix and reference `auth.users.id`. Existing KiKi, Clear, Nemawashi, HOSHI, OCO and other service tables are not reused as Yukou content tables.

## Applied Phase 1 data model

- `yukou_profiles`: Yukou username and public profile linked to the shared auth identity.
- `yukou_blogs`: owner, title, visibility, publication state, template, Website Theme, Discovery Theme, and comment setting.
- `yukou_templates`: versionable starter-template metadata and configuration; six initial templates are seeded.
- `yukou_blog_pages`: custom pages, page paths, Visual/Code editor mode, block content, and source HTML/CSS/JS.
- `yukou_blog_posts`: traditional posts, slugs, excerpts, content, cover art and publication state.
- `yukou_comments`: comments on posts/pages, author identity and moderation status.

## Planned later data model

- `yukou_characters`: OC profiles and custom attributes.
- `yukou_universes`: fictional worlds and collections.
- `yukou_character_relationships`: typed relationships between characters.
- `yukou_stories` and `yukou_story_chapters`: stories and chapters.
- `yukou_content_links`: references between blogs, pages, posts, characters, universes, stories, and playlists.
- `yukou_playlists`: references to Clear playlist IDs; do not duplicate Clear audio or playlist ownership data.
- `yukou_follows` and `yukou_bookmarks`: community relationships and saved content.

## Access model

- Every Yukou table has RLS enabled.
- Public readers can read only public, published blogs and their published pages/posts.
- Owners can manage their own blogs and content.
- Unlisted/private content is owner-only through direct Data API access until a trusted unlisted-link resolver is implemented.
- Public comments must be approved and attached to published content on public blogs.
- Authors can edit only their pending comments; blog owners moderate comments.
- Explicit table grants accompany RLS because new public-schema tables may not be exposed automatically.
- RLS is not a substitute for application-level abuse controls; comment rate limits, reporting and moderation UI are still required.

## Identity

Nemawashi is the intended account experience. The shared KiKi project already uses Supabase Auth identities and profile IDs linked to `auth.users`; Yukou therefore keys ownership to that same stable UUID. Never trust a client-supplied user ID or editable profile metadata for ownership.

## Blog rendering security

User HTML/CSS/JavaScript is stored as source only. It must not execute inside the authenticated Yukou application origin. The production renderer should use a separate origin and a restrictive sandbox. Do not pass session cookies, access tokens, local storage, or privileged APIs into user content. Start with a conservative CSP and explicitly allow only required capabilities.

## Clear integration

Store references to Clear playlist/track identifiers and request playback through Clear's supported interfaces. Do not duplicate imported audio, bypass Clear access rules, or expose private playlist metadata. Confirm the integration contract and allowed embed origin before implementation.

## Phase 1 boundary

The shared KiKi database foundation and core tables are in place.

## Phase 2 — Blog Studio foundation

- Static browser app connects to the existing KiKi Supabase project using its publishable key.
- Email magic-link sign-in reuses existing Auth users and disables automatic account creation.
- Username onboarding writes the authenticated user's UUID to `yukou_profiles`.
- One private draft blog per account can be created from the six seeded templates, with a matching draft home page.
- Publishing and unpublishing are explicit owner actions; publication updates the home page and blog visibility.
- Public `/@username` rendering reads only published public content through RLS.

The full visual builder, code editor, custom page management, post editor, unlisted-link resolver, isolated custom-code renderer, comments UI, and live discovery remain later milestones. A `404.html` fallback is included for GitHub Pages so direct `/@username` requests can boot the app; custom hosting should provide an equivalent fallback/rewrite.
