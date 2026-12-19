create table if not exists public.yukou_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint yukou_profiles_username_format check (username = lower(username) and username ~ '^[a-z0-9][a-z0-9_-]{2,29}$')
);

create table if not exists public.yukou_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text not null unique,
  name text not null,
  description text not null default '',
  category text not null,
  preview_color text not null default '#eee8f0',
  config jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  constraint yukou_templates_key_format check (template_key ~ '^[a-z0-9][a-z0-9_-]{1,49}$')
);

create table if not exists public.yukou_blogs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled blog',
  description text not null default '',
  visibility text not null default 'private',
  publication_status text not null default 'draft',
  template_id uuid references public.yukou_templates(id) on delete set null,
  website_theme jsonb not null default '{}'::jsonb,
  discovery_theme jsonb not null default '{}'::jsonb,
  comments_enabled boolean not null default true,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint yukou_blogs_visibility check (visibility in ('public','unlisted','private')),
  constraint yukou_blogs_publication_status check (publication_status in ('draft','published')),
  constraint yukou_blogs_title_length check (char_length(title) between 1 and 120)
);

create unique index if not exists yukou_blogs_one_per_owner on public.yukou_blogs(owner_id);

create table if not exists public.yukou_blog_pages (
  id uuid primary key default gen_random_uuid(),
  blog_id uuid not null references public.yukou_blogs(id) on delete cascade,
  path text not null,
  title text not null,
  page_kind text not null default 'page',
  editor_mode text not null default 'visual',
  content jsonb not null default '{}'::jsonb,
  source_html text,
  source_css text,
  source_js text,
  publication_status text not null default 'draft',
  sort_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint yukou_blog_pages_path_format check (path = '/' or path ~ '^/[a-z0-9][a-z0-9/_-]{0,119}$'),
  constraint yukou_blog_pages_kind check (page_kind in ('home','about','page')),
  constraint yukou_blog_pages_editor_mode check (editor_mode in ('visual','code')),
  constraint yukou_blog_pages_publication_status check (publication_status in ('draft','published')),
  unique (blog_id, path)
);

create table if not exists public.yukou_blog_posts (
  id uuid primary key default gen_random_uuid(),
  blog_id uuid not null references public.yukou_blogs(id) on delete cascade,
  title text not null,
  slug text not null,
  excerpt text not null default '',
  content jsonb not null default '{}'::jsonb,
  cover_image_url text,
  publication_status text not null default 'draft',
  comments_enabled boolean not null default true,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint yukou_blog_posts_slug_format check (slug = lower(slug) and slug ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
  constraint yukou_blog_posts_publication_status check (publication_status in ('draft','published')),
  constraint yukou_blog_posts_title_length check (char_length(title) between 1 and 180),
  unique (blog_id, slug)
);

create table if not exists public.yukou_comments (
  id uuid primary key default gen_random_uuid(),
  blog_id uuid not null references public.yukou_blogs(id) on delete cascade,
  post_id uuid references public.yukou_blog_posts(id) on delete cascade,
  page_id uuid references public.yukou_blog_pages(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  moderation_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint yukou_comments_one_target check ((post_id is not null and page_id is null) or (post_id is null and page_id is not null)),
  constraint yukou_comments_moderation_status check (moderation_status in ('pending','approved','rejected')),
  constraint yukou_comments_content_length check (char_length(content) between 1 and 4000)
);

create index if not exists yukou_blogs_owner_idx on public.yukou_blogs(owner_id);
create index if not exists yukou_blogs_discovery_idx on public.yukou_blogs(visibility, publication_status, published_at desc);
create index if not exists yukou_blog_pages_blog_idx on public.yukou_blog_pages(blog_id, sort_order);
create index if not exists yukou_blog_posts_blog_idx on public.yukou_blog_posts(blog_id, publication_status, published_at desc);
create index if not exists yukou_comments_target_idx on public.yukou_comments(blog_id, post_id, page_id, created_at);

alter table public.yukou_profiles enable row level security;
alter table public.yukou_templates enable row level security;
alter table public.yukou_blogs enable row level security;
alter table public.yukou_blog_pages enable row level security;
alter table public.yukou_blog_posts enable row level security;
alter table public.yukou_comments enable row level security;

create policy "Yukou profiles are publicly readable" on public.yukou_profiles for select to anon, authenticated using (true);
create policy "Users create their own Yukou profile" on public.yukou_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update their own Yukou profile" on public.yukou_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Published Yukou templates are readable" on public.yukou_templates for select to anon, authenticated using (is_published = true);

create policy "Public Yukou blogs and owners are readable" on public.yukou_blogs for select to anon, authenticated using ((visibility = 'public' and publication_status = 'published') or (select auth.uid()) = owner_id);
create policy "Users create their own Yukou blogs" on public.yukou_blogs for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Users update their own Yukou blogs" on public.yukou_blogs for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Users delete their own Yukou blogs" on public.yukou_blogs for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "Public Yukou pages and owners are readable" on public.yukou_blog_pages for select to anon, authenticated using (exists (select 1 from public.yukou_blogs b where b.id = blog_id and ((b.visibility = 'public' and b.publication_status = 'published' and publication_status = 'published') or b.owner_id = (select auth.uid()))));
create policy "Blog owners create Yukou pages" on public.yukou_blog_pages for insert to authenticated with check (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));
create policy "Blog owners update Yukou pages" on public.yukou_blog_pages for update to authenticated using (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid()))) with check (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));
create policy "Blog owners delete Yukou pages" on public.yukou_blog_pages for delete to authenticated using (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));

create policy "Public Yukou posts and owners are readable" on public.yukou_blog_posts for select to anon, authenticated using (exists (select 1 from public.yukou_blogs b where b.id = blog_id and ((b.visibility = 'public' and b.publication_status = 'published' and publication_status = 'published') or b.owner_id = (select auth.uid()))));
create policy "Blog owners create Yukou posts" on public.yukou_blog_posts for insert to authenticated with check (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));
create policy "Blog owners update Yukou posts" on public.yukou_blog_posts for update to authenticated using (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid()))) with check (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));
create policy "Blog owners delete Yukou posts" on public.yukou_blog_posts for delete to authenticated using (exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));

create policy "Visible Yukou comments are readable" on public.yukou_comments for select to anon, authenticated using (moderation_status = 'approved' or author_id = (select auth.uid()) or exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));
create policy "Signed-in readers can comment on public Yukou content" on public.yukou_comments for insert to authenticated with check (author_id = (select auth.uid()) and exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.visibility = 'public' and b.publication_status = 'published' and b.comments_enabled = true) and ((post_id is not null and exists (select 1 from public.yukou_blog_posts p where p.id = post_id and p.blog_id = blog_id and p.publication_status = 'published' and p.comments_enabled = true)) or (page_id is not null and exists (select 1 from public.yukou_blog_pages p where p.id = page_id and p.blog_id = blog_id and p.publication_status = 'published'))));
create policy "Authors and blog owners update Yukou comments" on public.yukou_comments for update to authenticated using (author_id = (select auth.uid()) or exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid()))) with check (author_id = (select auth.uid()) or exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));
create policy "Authors and blog owners delete Yukou comments" on public.yukou_comments for delete to authenticated using (author_id = (select auth.uid()) or exists (select 1 from public.yukou_blogs b where b.id = blog_id and b.owner_id = (select auth.uid())));

grant select on public.yukou_profiles to anon, authenticated;
grant insert, update on public.yukou_profiles to authenticated;
grant select on public.yukou_templates to anon, authenticated;
grant select, insert, update, delete on public.yukou_blogs to authenticated;
grant select on public.yukou_blogs to anon;
grant select, insert, update, delete on public.yukou_blog_pages to authenticated;
grant select on public.yukou_blog_pages to anon;
grant select, insert, update, delete on public.yukou_blog_posts to authenticated;
grant select on public.yukou_blog_posts to anon;
grant select, insert, update, delete on public.yukou_comments to authenticated;
grant select on public.yukou_comments to anon;

insert into public.yukou_templates (template_key, name, description, category, preview_color, config, is_published)
values
('soft-journal','Soft Journal','A gentle personal journal with a welcoming homepage and readable entries.','Personal','#e9e1ed','{"layout":"journal","mood":"soft","accent":"lilac"}'::jsonb,true),
('independent-web','Independent Web','A playful, nostalgic starting point inspired by the handmade web.','Retro web','#e5e9ed','{"layout":"classic-web","mood":"nostalgic","accent":"blue"}'::jsonb,true),
('scrapbook','Scrapbook','A layered archive for images, notes, collections and small discoveries.','Scrapbook','#f1e2e8','{"layout":"scrapbook","mood":"collage","accent":"rose"}'::jsonb,true),
('literary','Literary','A typography-led home for essays, reading notes and long-form writing.','Literature','#eee9df','{"layout":"editorial","mood":"quiet","accent":"ink"}'::jsonb,true),
('character-archive','Character Archive','A structured home for original characters, profiles and connected lore.','OC archive','#e6e9df','{"layout":"archive","mood":"curated","accent":"sage"}'::jsonb,true),
('minimal-home','Minimal Home','A calm, flexible canvas with plenty of room for your own direction.','Minimal','#e8e7e3','{"layout":"minimal","mood":"clean","accent":"stone"}'::jsonb,true)
on conflict (template_key) do update set name=excluded.name, description=excluded.description, category=excluded.category, preview_color=excluded.preview_color, config=excluded.config, is_published=excluded.is_published;
