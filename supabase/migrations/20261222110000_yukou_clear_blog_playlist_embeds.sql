-- Allow a Clear playlist connection to target a Yukou blog as well as a character or universe.
alter table public.yukou_playlist_connections
  add column if not exists blog_id uuid references public.yukou_blogs(id) on delete cascade;

alter table public.yukou_playlist_connections
  drop constraint if exists yukou_playlist_connection_one_target;
alter table public.yukou_playlist_connections
  add constraint yukou_playlist_connection_one_target
  check (num_nonnulls(character_id, universe_id, blog_id) = 1);

create unique index if not exists yukou_playlist_connection_blog_unique
  on public.yukou_playlist_connections(owner_id, playlist_id, blog_id)
  where blog_id is not null;

drop policy if exists "Owners manage Yukou playlist connections" on public.yukou_playlist_connections;
create policy "Owners manage Yukou playlist connections"
on public.yukou_playlist_connections for all to authenticated
using ((select auth.uid()) = owner_id)
with check (
  (select auth.uid()) = owner_id
  and exists (
    select 1 from public.clear_user_playlists p
    where p.id = playlist_id and p.user_id = (select auth.uid())
  )
  and (
    (character_id is not null and exists (
      select 1 from public.yukou_characters c
      where c.id = character_id and c.owner_id = (select auth.uid())
    ))
    or
    (universe_id is not null and exists (
      select 1 from public.yukou_universes u
      where u.id = universe_id and u.owner_id = (select auth.uid())
    ))
    or
    (blog_id is not null and exists (
      select 1 from public.yukou_blogs b
      where b.id = blog_id and b.owner_id = (select auth.uid())
    ))
  )
);

drop policy if exists "Public can read connections to public creative works" on public.yukou_playlist_connections;
create policy "Public can read connections to public creative works"
on public.yukou_playlist_connections for select to anon, authenticated
using (
  exists (
    select 1 from public.clear_user_playlists p
    where p.id = playlist_id and p.is_public = true
  )
  and (
    (character_id is not null and exists (
      select 1 from public.yukou_characters c
      where c.id = character_id and c.visibility = 'public' and c.publication_status = 'published'
    ))
    or
    (universe_id is not null and exists (
      select 1 from public.yukou_universes u
      where u.id = universe_id and u.visibility = 'public' and u.publication_status = 'published'
    ))
    or
    (blog_id is not null and exists (
      select 1 from public.yukou_blogs b
      where b.id = blog_id and b.visibility = 'public' and b.publication_status = 'published'
    ))
  )
);

grant select on public.yukou_playlist_connections to anon, authenticated;
grant insert, update, delete on public.yukou_playlist_connections to authenticated;
