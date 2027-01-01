-- Football, Carrom and Pool. Run once, after the earlier migrations. Safe to run again.
insert into public.game_catalog (id, name, category, sort_order, is_playable) values
  ('football', 'Flick Football', 'original', 40, true),
  ('carrom', 'Carrom', 'classic', 41, true),
  ('pool', 'Pool', 'classic', 42, true)
on conflict (id) do nothing;
