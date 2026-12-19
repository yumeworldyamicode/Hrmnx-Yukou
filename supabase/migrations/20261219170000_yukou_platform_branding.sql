create table if not exists public.yukou_platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.yukou_platform_settings (
  id integer primary key check (id = 1),
  logo_url text,
  favicon_url text,
  updated_at timestamptz not null default now()
);
insert into public.yukou_platform_settings (id) values (1) on conflict (id) do nothing;
alter table public.yukou_platform_admins enable row level security;
alter table public.yukou_platform_settings enable row level security;
create policy "Platform admins can read admin membership" on public.yukou_platform_admins for select to authenticated using (user_id = (select auth.uid()));
create policy "Yukou branding is publicly readable" on public.yukou_platform_settings for select to anon, authenticated using (true);
create policy "Only platform admins update Yukou branding" on public.yukou_platform_settings for update to authenticated using (exists (select 1 from public.yukou_platform_admins a where a.user_id = (select auth.uid()))) with check (exists (select 1 from public.yukou_platform_admins a where a.user_id = (select auth.uid())));
create policy "Only platform admins insert Yukou branding" on public.yukou_platform_settings for insert to authenticated with check (exists (select 1 from public.yukou_platform_admins a where a.user_id = (select auth.uid())));
grant select on public.yukou_platform_settings to anon, authenticated;
grant insert, update on public.yukou_platform_settings to authenticated;
grant select on public.yukou_platform_admins to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('website-assets','website-assets',true,5242880,array['image/png','image/jpeg','image/webp','image/svg+xml','image/x-icon','image/vnd.microsoft.icon'])
on conflict (id) do update set public=true;
create policy "Public can read Yukou website assets" on storage.objects for select to anon, authenticated using (bucket_id = 'website-assets');
create policy "Platform admins upload Yukou branding" on storage.objects for insert to authenticated with check (bucket_id = 'website-assets' and name like 'platform/branding/%' and exists (select 1 from public.yukou_platform_admins a where a.user_id = (select auth.uid())));
create policy "Platform admins update Yukou branding" on storage.objects for update to authenticated using (bucket_id = 'website-assets' and name like 'platform/branding/%' and exists (select 1 from public.yukou_platform_admins a where a.user_id = (select auth.uid()))) with check (bucket_id = 'website-assets' and name like 'platform/branding/%' and exists (select 1 from public.yukou_platform_admins a where a.user_id = (select auth.uid())));
