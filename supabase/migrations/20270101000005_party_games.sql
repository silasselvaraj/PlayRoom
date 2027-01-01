-- Eight more games. Run once, after the earlier migrations. Safe to run again.
insert into public.game_catalog (id, name, category, sort_order, is_playable) values
  ('two-truths', 'Two Truths and a Lie', 'classic', 32, true),
  ('same-page', 'Same Page?', 'original', 33, true),
  ('liars-dice', 'Liar''s Dice', 'classic', 34, true),
  ('wall-run', 'Wall Run', 'original', 35, true),
  ('move-cards', 'Move Cards', 'original', 36, true),
  ('bazaar', 'Bazaar', 'original', 37, true),
  ('five-dice', 'Five Dice', 'classic', 38, true),
  ('gin-rummy', 'Gin Rummy', 'classic', 39, true)
on conflict (id) do nothing;
