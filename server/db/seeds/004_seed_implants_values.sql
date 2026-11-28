-- Seed data pour les valeurs par niveau des implants

-- Génie (valeurs nulles, pas besoin d'insérer)
-- Réplicateur (valeurs nulles, pas besoin d'insérer)
-- Sain et sauf (valeurs nulles, pas besoin d'insérer)
-- Chameau (valeurs nulles, pas besoin d'insérer)
-- Monsieur Clone (valeurs nulles, pas besoin d'insérer)

-- Geek
INSERT INTO implant_value (implant_id, level, value) VALUES
  (5, 1, 5), (5, 2, 10), (5, 3, 15), (5, 4, 20), (5, 5, 25),
  (5, 6, 30), (5, 7, 35), (5, 8, 40), (5, 9, 50), (5, 10, 60)
ON CONFLICT DO NOTHING;

-- Chanceux (valeurs nulles, pas besoin d'insérer)

-- Raciste
INSERT INTO implant_value (implant_id, level, value) VALUES
  (7, 1, 0.01), (7, 2, 0.02), (7, 3, 0.03), (7, 4, 0.04), (7, 5, 0.05)
ON CONFLICT DO NOTHING;

-- Urgentiste
INSERT INTO implant_value (implant_id, level, value) VALUES
  (8, 1, 5), (8, 2, 10), (8, 3, 15), (8, 4, 20), (8, 5, 25),
  (8, 6, 30), (8, 7, 35), (8, 8, 40), (8, 9, 50), (8, 10, 60)
ON CONFLICT DO NOTHING;

-- Prestidigitateur
INSERT INTO implant_value (implant_id, level, value) VALUES
  (9, 1, 5), (9, 2, 10), (9, 3, 15), (9, 4, 20), (9, 5, 25),
  (9, 6, 30), (9, 7, 35), (9, 8, 40), (9, 9, 50), (9, 10, 60)
ON CONFLICT DO NOTHING;

-- Flash Gordon
INSERT INTO implant_value (implant_id, level, value) VALUES
  (10, 1, 1), (10, 2, 2)
ON CONFLICT DO NOTHING;

-- Inépuisable
INSERT INTO implant_value (implant_id, level, value) VALUES
  (11, 1, 39), (11, 2, 77), (11, 3, 114), (11, 4, 150), (11, 5, 185),
  (11, 6, 219), (11, 7, 252), (11, 8, 284), (11, 9, 315), (11, 10, 345)
ON CONFLICT DO NOTHING;

-- Peau d'argent
INSERT INTO implant_value (implant_id, level, value) VALUES
  (12, 1, 5), (12, 2, 10), (12, 3, 15), (12, 4, 20), (12, 5, 25),
  (12, 6, 30), (12, 7, 35), (12, 8, 40), (12, 9, 50), (12, 10, 60)
ON CONFLICT DO NOTHING;

-- Ingénieur
INSERT INTO implant_value (implant_id, level, value) VALUES
  (13, 1, 5), (13, 2, 10), (13, 3, 15), (13, 4, 20), (13, 5, 25),
  (13, 6, 30), (13, 7, 35), (13, 8, 40), (13, 9, 50), (13, 10, 60)
ON CONFLICT DO NOTHING;

-- Brute
INSERT INTO implant_value (implant_id, level, value) VALUES
  (14, 1, 5), (14, 2, 10), (14, 3, 15), (14, 4, 20), (14, 5, 25),
  (14, 6, 30), (14, 7, 35), (14, 8, 40), (14, 9, 50), (14, 10, 60)
ON CONFLICT DO NOTHING;

-- Rôdeur
INSERT INTO implant_value (implant_id, level, value) VALUES
  (15, 1, 5), (15, 2, 10), (15, 3, 15), (15, 4, 20), (15, 5, 25),
  (15, 6, 30), (15, 7, 35), (15, 8, 40), (15, 9, 50), (15, 10, 60)
ON CONFLICT DO NOTHING;

-- Peau d'acier
INSERT INTO implant_value (implant_id, level, value) VALUES
  (16, 1, 29), (16, 2, 57), (16, 3, 84), (16, 4, 110), (16, 5, 135),
  (16, 6, 159), (16, 7, 182), (16, 8, 204), (16, 9, 225), (16, 10, 245)
ON CONFLICT DO NOTHING;

-- La Main Bleue (valeurs nulles, pas besoin d'insérer)

-- Éclaireur
INSERT INTO implant_value (implant_id, level, value) VALUES
  (18, 1, 0.02), (18, 2, 0.04), (18, 3, 0.06), (18, 4, 0.08), (18, 5, 0.1),
  (18, 6, 0.12), (18, 7, 0.14), (18, 8, 0.16), (18, 9, 0.18), (18, 10, 0.2)
ON CONFLICT DO NOTHING;

-- Je te vois
INSERT INTO implant_value (implant_id, level, value) VALUES
  (19, 1, 5), (19, 2, 10), (19, 3, 15), (19, 4, 20), (19, 5, 25),
  (19, 6, 30), (19, 7, 35), (19, 8, 40), (19, 9, 50), (19, 10, 60)
ON CONFLICT DO NOTHING;

-- Scientifique
INSERT INTO implant_value (implant_id, level, value) VALUES
  (20, 1, 6), (20, 2, 12), (20, 3, 18), (20, 4, 24), (20, 5, 30),
  (20, 6, 36), (20, 7, 42), (20, 8, 48), (20, 9, 54), (20, 10, 60)
ON CONFLICT DO NOTHING;

-- Économe (valeurs nulles, pas besoin d'insérer)

-- Félin
INSERT INTO implant_value (implant_id, level, value) VALUES
  (22, 1, 6), (22, 2, 12), (22, 3, 18), (22, 4, 24), (22, 5, 30),
  (22, 6, 36), (22, 7, 42), (22, 8, 48), (22, 9, 54), (22, 10, 60)
ON CONFLICT DO NOTHING;

-- Aide de camp
INSERT INTO implant_value (implant_id, level, value) VALUES
  (23, 1, 0.02), (23, 2, 0.04), (23, 3, 0.06), (23, 4, 0.08), (23, 5, 0.1),
  (23, 6, 0.12), (23, 7, 0.14), (23, 8, 0.16), (23, 9, 0.18), (23, 10, 0.2)
ON CONFLICT DO NOTHING;

-- Commando
INSERT INTO implant_value (implant_id, level, value) VALUES
  (24, 1, 0.005), (24, 2, 0.01), (24, 3, 0.015), (24, 4, 0.02), (24, 5, 0.025),
  (24, 6, 0.03), (24, 7, 0.035), (24, 8, 0.04), (24, 9, 0.045), (24, 10, 0.05)
ON CONFLICT DO NOTHING;

-- Ninja
INSERT INTO implant_value (implant_id, level, value) VALUES
  (25, 1, 0.02), (25, 2, 0.04), (25, 3, 0.06), (25, 4, 0.08), (25, 5, 0.1),
  (25, 6, 0.12), (25, 7, 0.14), (25, 8, 0.16), (25, 9, 0.18)
ON CONFLICT DO NOTHING;

-- Polyvalent
INSERT INTO implant_value (implant_id, level, value) VALUES
  (26, 1, 3), (26, 2, 6), (26, 3, 9), (26, 4, 12), (26, 5, 15),
  (26, 6, 18), (26, 7, 21), (26, 8, 24), (26, 9, 27)
ON CONFLICT DO NOTHING;

-- Tireur d'élite
INSERT INTO implant_value (implant_id, level, value) VALUES
  (27, 1, 0.1), (27, 2, 0.2), (27, 3, 0.3), (27, 4, 0.4), (27, 5, 0.5),
  (27, 6, 0.6), (27, 7, 0.7), (27, 8, 0.8), (27, 9, 0.9)
ON CONFLICT DO NOTHING;

-- Oeil de lynx
INSERT INTO implant_value (implant_id, level, value) VALUES
  (28, 1, 0.02), (28, 2, 0.04), (28, 3, 0.06), (28, 4, 0.08), (28, 5, 0.1),
  (28, 6, 0.12), (28, 7, 0.14), (28, 8, 0.16), (28, 9, 0.18)
ON CONFLICT DO NOTHING;

-- Enragé
INSERT INTO implant_value (implant_id, level, value) VALUES
  (29, 1, 0.1), (29, 2, 0.2), (29, 3, 0.3), (29, 4, 0.4), (29, 5, 0.5),
  (29, 6, 0.6), (29, 7, 0.7), (29, 8, 0.8), (29, 9, 0.9)
ON CONFLICT DO NOTHING;
