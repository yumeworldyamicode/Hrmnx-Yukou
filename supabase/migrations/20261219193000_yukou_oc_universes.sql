create table if not exists public.yukou_universes (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(title) between 1 and 100), slug text not null check(slug=lower(slug) and slug ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
 description text not null default '', cover_image_url text, visibility text not null default 'private' check(visibility in ('private','unlisted','public')),
 publication_status text not null default 'draft' check(publication_status in ('draft','published')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(owner_id,slug)
);
create table if not exists public.yukou_characters (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 display_name text not null check(char_length(display_name) between 1 and 100), slug text not null check(slug=lower(slug) and slug ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
 pronouns text not null default '', age_label text not null default '', species text not null default '', role_label text not null default '',
 summary text not null default '', personality text not null default '', backstory text not null default '', appearance text not null default '', avatar_url text,
 visibility text not null default 'private' check(visibility in ('private','unlisted','public')),
 publication_status text not null default 'draft' check(publication_status in ('draft','published')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(owner_id,slug)
);
create table if not exists public.yukou_universe_characters (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 universe_id uuid not null references public.yukou_universes(id) on delete cascade,
 character_id uuid not null references public.yukou_characters(id) on delete cascade,
 created_at timestamptz not null default now(), unique(universe_id,character_id)
);
create table if not exists public.yukou_character_relationships (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 source_character_id uuid not null references public.yukou_characters(id) on delete cascade,
 target_character_id uuid not null references public.yukou_characters(id) on delete cascade,
 label text not null check(char_length(label) between 1 and 80), description text not null default '',
 created_at timestamptz not null default now(), check(source_character_id <> target_character_id),
 unique(owner_id,source_character_id,target_character_id,label)
);
create index if not exists yukou_universes_owner_idx on public.yukou_universes(owner_id,created_at desc);
create index if not exists yukou_characters_owner_idx on public.yukou_characters(owner_id,created_at desc);
create index if not exists yukou_universe_characters_universe_idx on public.yukou_universe_characters(universe_id);
create index if not exists yukou_universe_characters_character_idx on public.yukou_universe_characters(character_id);
create index if not exists yukou_character_relationships_owner_idx on public.yukou_character_relationships(owner_id);
alter table public.yukou_universes enable row level security;
alter table public.yukou_characters enable row level security;
alter table public.yukou_universe_characters enable row level security;
alter table public.yukou_character_relationships enable row level security;
create policy "Owners manage their Yukou universes" on public.yukou_universes for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
create policy "Published Yukou universes are public" on public.yukou_universes for select to anon,authenticated using(visibility='public' and publication_status='published');
create policy "Owners manage their Yukou characters" on public.yukou_characters for all to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
create policy "Published Yukou characters are public" on public.yukou_characters for select to anon,authenticated using(visibility='public' and publication_status='published');
create policy "Owners manage universe character links" on public.yukou_universe_characters for all to authenticated
using((select auth.uid())=owner_id and exists(select 1 from public.yukou_universes u where u.id=universe_id and u.owner_id=(select auth.uid())) and exists(select 1 from public.yukou_characters c where c.id=character_id and c.owner_id=(select auth.uid())))
with check((select auth.uid())=owner_id and exists(select 1 from public.yukou_universes u where u.id=universe_id and u.owner_id=(select auth.uid())) and exists(select 1 from public.yukou_characters c where c.id=character_id and c.owner_id=(select auth.uid())));
create policy "Public can read links between published creative works" on public.yukou_universe_characters for select to anon,authenticated
using(exists(select 1 from public.yukou_universes u where u.id=universe_id and u.visibility='public' and u.publication_status='published') and exists(select 1 from public.yukou_characters c where c.id=character_id and c.visibility='public' and c.publication_status='published'));
create policy "Owners manage their character relationships" on public.yukou_character_relationships for all to authenticated
using((select auth.uid())=owner_id and exists(select 1 from public.yukou_characters c where c.id=source_character_id and c.owner_id=(select auth.uid())) and exists(select 1 from public.yukou_characters c where c.id=target_character_id and c.owner_id=(select auth.uid())))
with check((select auth.uid())=owner_id and exists(select 1 from public.yukou_characters c where c.id=source_character_id and c.owner_id=(select auth.uid())) and exists(select 1 from public.yukou_characters c where c.id=target_character_id and c.owner_id=(select auth.uid())));
create policy "Public can read relationships between published characters" on public.yukou_character_relationships for select to anon,authenticated
using(exists(select 1 from public.yukou_characters c where c.id=source_character_id and c.visibility='public' and c.publication_status='published') and exists(select 1 from public.yukou_characters c where c.id=target_character_id and c.visibility='public' and c.publication_status='published'));
grant select,insert,update,delete on public.yukou_universes,public.yukou_characters,public.yukou_universe_characters,public.yukou_character_relationships to authenticated;
grant select on public.yukou_universes,public.yukou_characters,public.yukou_universe_characters,public.yukou_character_relationships to anon;
