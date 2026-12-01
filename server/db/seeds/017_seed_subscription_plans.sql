-- Seed des plans d'abonnement. Le lien d'achat n'est pose qu'a la creation :
-- les admins le modifient ensuite depuis le simulateur.
INSERT INTO subscription_plan (
  code,
  label,
  duration_ingame_years,
  price_cents,
  sort_order,
  is_active,
  purchase_url
)
VALUES
  ('annual_1', '1 an', 1, 50000, 1, true, 'https://k-link.kessler.industries/boutique/mes-boutiques/cmn8hq6z4003xpn08fkrl8n3l'),
  ('annual_6', '6 ans', 6, 250000, 2, true, 'https://k-link.kessler.industries/boutique/mes-boutiques/cmn8hq6z4003xpn08fkrl8n3l'),
  ('annual_12', '12 ans', 12, 450000, 3, true, 'https://k-link.kessler.industries/boutique/mes-boutiques/cmn8hq6z4003xpn08fkrl8n3l'),
  ('lifetime', 'Illimité', NULL, 800000, 4, true, 'https://k-link.kessler.industries/boutique/mes-boutiques/cmn8hq6z4003xpn08fkrl8n3l')
ON CONFLICT (code) DO UPDATE
SET
  label = EXCLUDED.label,
  duration_ingame_years = EXCLUDED.duration_ingame_years,
  price_cents = EXCLUDED.price_cents,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;
