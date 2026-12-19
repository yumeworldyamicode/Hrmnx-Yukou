drop policy if exists "Signed-in readers can comment on public Yukou content" on public.yukou_comments;
create policy "Signed-in readers can comment on public Yukou content"
on public.yukou_comments for insert to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.yukou_blogs b
    where b.id = yukou_comments.blog_id
      and b.visibility = 'public'
      and b.publication_status = 'published'
      and b.comments_enabled = true
  )
  and (
    (yukou_comments.post_id is not null and exists (
      select 1 from public.yukou_blog_posts p
      where p.id = yukou_comments.post_id
        and p.blog_id = yukou_comments.blog_id
        and p.publication_status = 'published'
        and p.comments_enabled = true
    ))
    or
    (yukou_comments.page_id is not null and exists (
      select 1 from public.yukou_blog_pages p
      where p.id = yukou_comments.page_id
        and p.blog_id = yukou_comments.blog_id
        and p.publication_status = 'published'
    ))
  )
);
