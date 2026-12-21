create table if not exists public.yukou_character_artworks (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 character_id uuid not null references public.yukou_characters(id) on delete cascade,
 label text not null default '' check(char_length(label)<=100),
 artwork_type text not null default 'character_design' check(artwork_type in ('character_design','illustration','outfit','expression','other')),
 image_url text not null,
 storage_path text not null,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create index if not exists yukou_character_artworks_character_idx on public.yukou_character_artworks(character_id,sort_order,created_at);
alter table public.yukou_character_artworks enable row level security;
create policy "Owners manage their character artwork" on public.yukou_character_artworks for all to authenticated
using ((select auth.uid())=owner_id)
with check ((select auth.uid())=owner_id and exists(select 1 from public.yukou_characters c where c.id=character_id and c.owner_id=(select auth.uid())));
create policy "Public can view published character artwork" on public.yukou_character_artworks for select to anon,authenticated
using (exists(select 1 from public.yukou_characters c where c.id=character_id and c.visibility='public' and c.publication_status='published'));
grant select,insert,update,delete on public.yukou_character_artworks to authenticated;
grant select on public.yukou_character_artworks to anon;