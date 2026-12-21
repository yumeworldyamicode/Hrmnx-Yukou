create table if not exists public.yukou_playlist_connections (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 playlist_id uuid not null references public.clear_user_playlists(id) on delete cascade,
 character_id uuid references public.yukou_characters(id) on delete cascade,
 universe_id uuid references public.yukou_universes(id) on delete cascade,
 title_override text not null default '',
 player_theme text not null default 'light' check(player_theme in ('light','dark','transparent')),
 show_cover boolean not null default true,
 show_queue boolean not null default true,
 show_lyrics boolean not null default true,
 custom_css text not null default '' check(char_length(custom_css) <= 12000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint yukou_playlist_connection_one_target check (
  (character_id is not null and universe_id is null) or
  (character_id is null and universe_id is not null)
 )
);
create unique index if not exists yukou_playlist_connection_character_unique on public.yukou_playlist_connections(owner_id,playlist_id,character_id) where character_id is not null;
create unique index if not exists yukou_playlist_connection_universe_unique on public.yukou_playlist_connections(owner_id,playlist_id,universe_id) where universe_id is not null;
create index if not exists yukou_playlist_connections_playlist_idx on public.yukou_playlist_connections(playlist_id);
alter table public.yukou_playlist_connections enable row level security;
create policy "Owners manage Yukou playlist connections" on public.yukou_playlist_connections for all to authenticated
using ((select auth.uid())=owner_id)
with check (
 (select auth.uid())=owner_id
 and exists(select 1 from public.clear_user_playlists p where p.id=playlist_id and p.user_id=(select auth.uid()))
 and (
  (character_id is not null and exists(select 1 from public.yukou_characters c where c.id=character_id and c.owner_id=(select auth.uid())))
  or
  (universe_id is not null and exists(select 1 from public.yukou_universes u where u.id=universe_id and u.owner_id=(select auth.uid())))
 )
);
create policy "Public can read connections to public creative works" on public.yukou_playlist_connections for select to anon,authenticated
using (
 exists(select 1 from public.clear_user_playlists p where p.id=playlist_id and p.is_public=true)
 and (
  (character_id is not null and exists(select 1 from public.yukou_characters c where c.id=character_id and c.visibility='public' and c.publication_status='published'))
  or
  (universe_id is not null and exists(select 1 from public.yukou_universes u where u.id=universe_id and u.visibility='public' and u.publication_status='published'))
 )
);
grant select,insert,update,delete on public.yukou_playlist_connections to authenticated;
grant select on public.yukou_playlist_connections to anon;
