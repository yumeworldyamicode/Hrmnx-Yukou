# Supabase setup

Yukou shares the existing Hrmnx KiKi Supabase project (`bftgnubawqwvpbqkldpm`). It reuses the project's Supabase Auth identities, so Yukou profile ownership is keyed to `auth.users.id`.

## Applied migrations

- `20261219150438_yukou_phase1_core.sql`: Yukou profiles, templates, blogs, pages, posts, comments, RLS policies, explicit Data API grants, and six starter templates.
- `20261219150505_yukou_phase1_rls_hardening.sql`: ensure public reads only include published content on public blogs, and constrain comment visibility and author moderation.
- `20261219150612_yukou_comment_identity_guard.sql`: prevent changing comment authorship or moving a comment to a different blog/page/post.
- `20261219150646_yukou_comment_target_scope.sql`: ensure new comments target a published post/page in the same public blog.
- `20261219193000_yukou_oc_universes.sql`: universes, character profiles, universe membership, character relationships, and owner/public RLS.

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
- Email registration and sign-in use magic links against the existing Auth project with `shouldCreateUser: true`. This creates a first-time identity in the shared Hrmnx Auth project, not a separate Yukou identity system. Existing identities sign in with the same email.
- Keep email sign-ups and email confirmation enabled. Configure `https://yukou.hrmnx.site/**` (and local development URLs if needed) in Auth URL Configuration / allowed redirect URLs.
- For the Hrmnx-branded sender, configure custom SMTP in the shared project and set the SMTP sender name to `Hrmnx Entertainment`. The HTML templates in `email-templates/` are ready to paste into the Magic Link and Confirm Signup template fields.
- See [email delivery setup](../docs/email-delivery.md) for SPF, DKIM, DMARC, and link-tracking guidance. These are hosted Auth settings and must be applied in Supabase; a repository commit does not change them.
- The first website is private and a draft. Public publishing is a separate explicit owner action.


## OC Studio and Blog Studio milestone

- OC Studio provides owner-scoped universes, character profiles, universe membership, and character relationships. New work defaults to private.
- Public visibility is available as an explicit choice; unlisted work is not included in public discovery.
- Blog Studio includes a post manager for creating, editing, saving drafts, and publishing posts in the existing blog. Published posts appear below the homepage on a public blog.
- The template gallery has original visual previews and adds Field Notes, Tiny Museum, Night Library, and Postcard Club as original Yukou template concepts.


## OC Studio and Blog Studio milestone

- OC Studio provides owner-scoped universes, character profiles, universe membership, and character relationships. New work defaults to private.
- Public visibility is available as an explicit choice; unlisted work is not included in public discovery.
- Blog Studio includes a post manager for creating, editing, saving drafts, and publishing posts in the existing blog.
- The template gallery has original visual previews and adds Field Notes, Tiny Museum, Night Library, and Postcard Club as original Yukou template concepts.
