-- Eight more games. Run once, after the earlier migrations. Safe to run again.
insert into public.game_catalog (id, name, category, sort_order, is_playable) values
  ('nine-mens-morris', 'Nine Men''s Morris', 'classic', 24, true),
  ('ultimate-tic-tac-toe', 'Ultimate Tic-Tac-Toe', 'classic', 25, true),
  ('dominoes', 'Dominoes', 'classic', 26, true),
  ('crazy-eights', 'Crazy Eights', 'classic', 27, true),
  ('pig', 'Pig', 'classic', 28, true),
  ('thin-ice', 'Thin Ice', 'original', 29, true),
  ('lighthouse', 'Lighthouse', 'original', 30, true),
  ('secret-auction', 'Secret Auction', 'original', 31, true)
on conflict (id) do nothing;
