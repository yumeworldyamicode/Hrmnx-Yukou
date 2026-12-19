drop policy if exists "Public Yukou pages and owners are readable" on public.yukou_blog_pages;
create policy "Public Yukou pages and owners are readable"
on public.yukou_blog_pages for select to anon, authenticated
using (exists (
  select 1 from public.yukou_blogs b
  where b.id = yukou_blog_pages.blog_id
    and ((b.visibility = 'public' and b.publication_status = 'published' and yukou_blog_pages.publication_status = 'published')
      or b.owner_id = (select auth.uid()))
));

drop policy if exists "Public Yukou posts and owners are readable" on public.yukou_blog_posts;
create policy "Public Yukou posts and owners are readable"
on public.yukou_blog_posts for select to anon, authenticated
using (exists (
  select 1 from public.yukou_blogs b
  where b.id = yukou_blog_posts.blog_id
    and ((b.visibility = 'public' and b.publication_status = 'published' and yukou_blog_posts.publication_status = 'published')
      or b.owner_id = (select auth.uid()))
));

drop policy if exists "Visible Yukou comments are readable" on public.yukou_comments;
create policy "Visible Yukou comments are readable"
on public.yukou_comments for select to anon, authenticated
using (
  author_id = (select auth.uid())
  or exists (select 1 from public.yukou_blogs b where b.id = yukou_comments.blog_id and b.owner_id = (select auth.uid()))
  or (
    moderation_status = 'approved'
    and exists (
      select 1 from public.yukou_blogs b
      where b.id = yukou_comments.blog_id and b.visibility = 'public' and b.publication_status = 'published'
        and (
          (yukou_comments.post_id is not null and exists (
            select 1 from public.yukou_blog_posts p
            where p.id = yukou_comments.post_id and p.blog_id = yukou_comments.blog_id and p.publication_status = 'published'
          ))
          or
          (yukou_comments.page_id is not null and exists (
            select 1 from public.yukou_blog_pages p
            where p.id = yukou_comments.page_id and p.blog_id = yukou_comments.blog_id and p.publication_status = 'published'
          ))
        )
    )
  )
);

drop policy if exists "Authors and blog owners update Yukou comments" on public.yukou_comments;
create policy "Authors edit pending Yukou comments"
on public.yukou_comments for update to authenticated
using (author_id = (select auth.uid()) and moderation_status = 'pending')
with check (author_id = (select auth.uid()) and moderation_status = 'pending');

drop policy if exists "Authors and blog owners delete Yukou comments" on public.yukou_comments;
create policy "Blog owners moderate Yukou comments"
on public.yukou_comments for update to authenticated
using (exists (select 1 from public.yukou_blogs b where b.id = yukou_comments.blog_id and b.owner_id = (select auth.uid())))
with check (exists (select 1 from public.yukou_blogs b where b.id = yukou_comments.blog_id and b.owner_id = (select auth.uid())));

create policy "Authors and blog owners delete Yukou comments"
on public.yukou_comments for delete to authenticated
using (
  author_id = (select auth.uid())
  or exists (select 1 from public.yukou_blogs b where b.id = yukou_comments.blog_id and b.owner_id = (select auth.uid()))
);
