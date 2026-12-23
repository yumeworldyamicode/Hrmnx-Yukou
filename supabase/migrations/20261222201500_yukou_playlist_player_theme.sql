alter table public.yukou_playlist_connections
  add column if not exists player_background text not null default '#101010',
  add column if not exists background_transparent boolean not null default false,
  add column if not exists player_text_color text not null default '#eeeeee',
  add column if not exists player_font text not null default 'DM Sans';

alter table public.yukou_playlist_connections
  drop constraint if exists yukou_playlist_connections_player_background_check,
  drop constraint if exists yukou_playlist_connections_player_text_color_check,
  drop constraint if exists yukou_playlist_connections_player_font_check;

alter table public.yukou_playlist_connections
  add constraint yukou_playlist_connections_player_background_check
    check (player_background ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint yukou_playlist_connections_player_text_color_check
    check (player_text_color ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint yukou_playlist_connections_player_font_check
    check (player_font in ('DM Sans','Manrope','Arial','Georgia','monospace'));
