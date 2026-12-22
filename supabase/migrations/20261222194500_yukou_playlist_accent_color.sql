-- Persist the accent color selected for each Yukou × Clear soundtrack connection.
alter table public.yukou_playlist_connections
  add column if not exists accent_color text not null default '#d9a7e8';

alter table public.yukou_playlist_connections
  drop constraint if exists yukou_playlist_connections_accent_color_check;

alter table public.yukou_playlist_connections
  add constraint yukou_playlist_connections_accent_color_check
  check (accent_color ~ '^#[0-9A-Fa-f]{6}$');
