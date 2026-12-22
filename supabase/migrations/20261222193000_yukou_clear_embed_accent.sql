-- Persist the accent color chosen for each Yukou Clear playlist embed.
alter table public.yukou_playlist_connections
  add column if not exists accent_color text not null default '#b8a4ff';

alter table public.yukou_playlist_connections
  drop constraint if exists yukou_playlist_connections_accent_color_check;

alter table public.yukou_playlist_connections
  add constraint yukou_playlist_connections_accent_color_check
  check (accent_color ~ '^#[0-9A-Fa-f]{6}$');
