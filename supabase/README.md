# Supabase setup status

Yukou needs a Supabase backend, but the correct project and Nemawashi identity bridge must be confirmed before changing any database.

The connected workspace currently lists one project, `KiKi`. This project has not been modified for Yukou.

Before the first migration:

1. Confirm whether Yukou should use the existing KiKi/Hrmnx Supabase project or a dedicated project.
2. Confirm how Nemawashi OAuth identities are verified by the backend and mapped to a stable UUID suitable for row-level security.
3. Confirm whether the browser receives a Supabase Auth session or whether all privileged writes go through a trusted server/Edge Function.
4. Design and review RLS policies for public, unlisted, private, owner-only, and comment data.
5. Create migrations with the Supabase CLI migration generator and verify them against a development environment before production.

Never commit service-role keys, secret keys, OAuth client secrets, or user tokens. Browser code may only use a publishable key with appropriate access policies.
