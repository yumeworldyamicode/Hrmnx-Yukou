-- Allow visitors to read repository files only for blogs that are publicly published.
grant select on public.yukou_blog_files to anon, authenticated;

drop policy if exists "Public can read published blog repository files" on public.yukou_blog_files;
create policy "Public can read published blog repository files"
on public.yukou_blog_files
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.yukou_blogs as b
    where b.id = yukou_blog_files.blog_id
      and b.visibility = 'public'
      and b.publication_status = 'published'
  )
);
