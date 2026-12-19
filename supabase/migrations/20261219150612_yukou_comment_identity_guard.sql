create schema if not exists yukou_private;
revoke all on schema yukou_private from public, anon, authenticated;

create or replace function yukou_private.prevent_comment_identity_changes()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.blog_id is distinct from old.blog_id
     or new.post_id is distinct from old.post_id
     or new.page_id is distinct from old.page_id
     or new.author_id is distinct from old.author_id then
    raise exception 'Yukou comment ownership and target fields cannot be changed';
  end if;
  return new;
end;
$$;

revoke all on function yukou_private.prevent_comment_identity_changes() from public, anon, authenticated;

drop trigger if exists yukou_comments_identity_immutable on public.yukou_comments;
create trigger yukou_comments_identity_immutable
before update on public.yukou_comments
for each row execute function yukou_private.prevent_comment_identity_changes();
