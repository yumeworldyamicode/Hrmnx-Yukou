# Yukou application architecture

## Product contract

- A creator can publish both traditional posts and standalone custom pages.
- Every blog has a stable path URL: `/@username`.
- Visibility states are `public`, `unlisted`, and `private`.
- Public blogs may appear in Discover. Unlisted blogs are reachable only by their direct URL and must not be indexed or recommended. Private blogs are owner-only.
- Comments are enabled by default, with per-blog controls, moderation, reporting, and rate limits required before launch.
- A blog can use the Visual Builder or Code Editor. These are separate authoring modes over shared publishing and asset services.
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

## Suggested data model

Core tables to design and migrate after the correct Supabase project and identity model are confirmed:

- `yukou_profiles`: Yukou-specific username and public profile, linked to the verified Nemawashi identity.
- `yukou_blogs`: owner, slug, title, description, visibility, publication state, and theme references.
- `yukou_blog_pages`: custom pages and page paths.
- `yukou_blog_posts`: post content, publication state, author, and timestamps.
- `yukou_blog_themes`: website and discovery theme settings.
- `yukou_templates`: versioned, reviewed starter templates.
- `yukou_blog_assets`: metadata and ownership for uploaded assets.
- `yukou_comments`: blog/post/page comments, moderation state, and parent thread.
- `yukou_characters`: OC profiles and custom attributes.
- `yukou_universes`: fictional worlds and collections.
- `yukou_character_relationships`: typed relationships between characters.
- `yukou_stories` and `yukou_story_chapters`: stories and chapters.
- `yukou_content_links`: references between blogs, pages, posts, characters, universes, stories, and playlists.
- `yukou_playlists`: references to Clear playlist IDs; do not duplicate Clear audio or playlist ownership data.
- `yukou_follows` and `yukou_bookmarks`: community relationships and saved content.

## Identity and Supabase

Nemawashi is the intended identity provider. Do not assume that a Nemawashi session is automatically a Supabase Auth session. Before enabling database access from a browser, establish the trusted token exchange/verification contract and how the user's stable ID maps to database authorization. Never trust a client-supplied user ID or editable profile metadata for ownership.

The connected Supabase workspace currently exposes a project named `KiKi`. Yukou has not been authorized to share that project's production database, so no database schema or project settings are changed in Phase 1. Confirm the intended project and identity bridge before creating migrations.

## Blog rendering security

User HTML/CSS/JavaScript must not execute inside the authenticated Yukou application origin. The production renderer should use a separate origin and a restrictive sandbox. Do not pass session cookies, access tokens, local storage, or privileged APIs into user content. Start with a conservative CSP and explicitly allow only required capabilities. Review uploads, embeds, links, and custom scripts before enabling public publishing.

## Clear integration

Store references to Clear playlist/track identifiers and request playback through Clear's supported interfaces. Do not duplicate imported audio, bypass Clear access rules, or expose private playlist metadata. Confirm the integration contract and allowed embed origin before implementation.

## Phase 1 boundary

The current repository is a frontend foundation and architecture draft. Authentication, database writes, publishing, comments, and live discovery are intentionally not represented as working features yet.
