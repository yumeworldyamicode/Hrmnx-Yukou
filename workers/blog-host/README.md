# Standalone Yukou blog host

Published websites are served from `https://blogs.yukou.hrmnx.site/@username`, on a separate origin from the authenticated Yukou app. The blog host is a Cloudflare Worker so creators' HTML, CSS and JavaScript never execute on `yukou.hrmnx.site`.

## One-time Cloudflare setup

1. Confirm that `hrmnx.site` is managed by the Cloudflare account you want to deploy from.
2. In Cloudflare DNS, add a proxied CNAME record:
   - **Name:** `blogs.yukou`
   - **Target:** `yukou.hrmnx.site`
   - **Proxy status:** Proxied
3. From this folder, install Wrangler and authenticate the Cloudflare account:
   ```sh
   npm install --save-dev wrangler
   npx wrangler login
   ```
4. Set the Supabase publishable key as a Worker secret. Use the same public `sb_publishable_...` key used by the Yukou browser app (never use a service-role or secret key):
   ```sh
   npx wrangler secret put SUPABASE_ANON_KEY
   ```
5. Deploy from this folder:
   ```sh
   npx wrangler deploy
   ```

The route in `wrangler.toml` attaches the Worker to `blogs.yukou.hrmnx.site/*`. Cloudflare must have the proxied DNS record before the route can receive traffic.

## Runtime behaviour

- Only blogs with `visibility = public` and `publication_status = published` are returned.
- Public repository files, published home-page source and published posts are read through the Supabase anon/publishable key and existing RLS policies.
- User code runs on `blogs.yukou.hrmnx.site`, not on the authenticated platform origin.
- No Yukou auth session, cookies, local storage or privileged platform APIs are passed to the blog.
- A restrictive response CSP blocks objects and prevents framing the published site. It allows common remote assets and creator scripts/styles.
- The Yukou app sends public blog links to this host. Existing `/@username` paths on the platform redirect to the standalone domain.

## Important

The Worker must use the Supabase **publishable** key only. Do not configure `SUPABASE_SERVICE_ROLE_KEY`, a secret API key, or any user session token. Public repository reads are intentionally limited by RLS to public, published blogs.

The Worker and application changes can be merged before DNS/Cloudflare setup, but published standalone URLs will not work until the DNS record, secret and Worker deployment are configured.
