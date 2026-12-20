create table if not exists public.yukou_blog_files (
 id uuid primary key default gen_random_uuid(),
 blog_id uuid not null references public.yukou_blogs(id) on delete cascade,
 path text not null check (char_length(path) between 1 and 500),
 name text not null check (char_length(name) between 1 and 180),
 kind text not null check (kind in ('file','folder','image')),
 content text not null default '',
 storage_path text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(blog_id,path)
);
create index if not exists yukou_blog_files_blog_path_idx on public.yukou_blog_files(blog_id,path);
alter table public.yukou_blog_files enable row level security;
create policy "Blog owners manage repository files" on public.yukou_blog_files for all to authenticated
using (exists(select 1 from public.yukou_blogs b where b.id=blog_id and b.owner_id=(select auth.uid())))
with check (exists(select 1 from public.yukou_blogs b where b.id=blog_id and b.owner_id=(select auth.uid())));
grant select,insert,update,delete on public.yukou_blog_files to authenticated;
