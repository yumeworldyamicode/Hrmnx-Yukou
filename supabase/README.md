# Supabase setup

Yukou shares the existing Hrmnx KiKi Supabase project (`bftgnubawqwvpbqkldpm`). It reuses the project's Supabase Auth identities, so Yukou profile ownership is keyed to `auth.users.id`.

## Applied migrations

- `20261219150438_yukou_phase1_core.sql`: Yukou profiles, templates, blogs, pages, posts, comments, RLS policies, explicit Data API grants, and six starter templates.
- `20261219150505_yukou_phase1_rls_hardening.sql`: ensure public reads only include published content on public blogs, and constrain comment visibility and author moderation.
- `20261219150612_yukou_comment_identity_guard.sql`: prevent changing comment authorship or moving a comment to a different blog/page/post.
- `20261219150646_yukou_comment_target_scope.sql`: ensure new comments target a published post/page in the same public blog.

## Security boundaries

- Every Yukou table has RLS enabled.
- Public/anonymous readers can only read public published blogs, published pages/posts within those blogs, published templates, and approved comments on public published content.
- Blog owners can manage their own content.
- Unlisted and private blog content is not exposed through the public Data API. Unlisted-link access will be implemented through a trusted resolver before it is advertised as working.
- Comments default to pending moderation; blog owners can approve or reject them. Authors cannot approve their own comments or alter comment authorship/targets.
- Explicit table grants are included because new public-schema tables may not be exposed automatically by Supabase.
- Never expose service-role keys or secrets in frontend code.
- Custom HTML/CSS/JavaScript is stored as source only. It must execute on a separate isolated origin/sandbox, never in the authenticated Yukou app origin.

## Current scope

The Phase 1 database foundation is live. OC/universe/story relationships, Clear playlist references, follows, bookmarks, publishing APIs, and isolated blog rendering remain later milestones.


## Phase 2 frontend connection

- The browser client uses the project URL and publishable API key. The publishable key is public by design; never replace it with a service-role or secret key.
- Sign-in uses email magic links against the existing Auth project with `shouldCreateUser: false`, so Yukou does not create a second identity system.
- Configure the deployed app origin in Supabase Auth URL Configuration / allowed redirect URLs. The redirect used by the app returns to the current Yukou page.
- The first website is private and a draft. Public publishing is a separate explicit owner action.
