-- December patch: implants, items and weapon kits. The protection score (an
-- internal stat) and the kit integrity and reach bonuses come from migration
-- 0011; the base speed of +3 and the drug boost are computed by the app.
--
-- Replayable: plain UPDATEs, effects upserted, removed effects deleted. The
-- production database does not replay seeds: run this file once there, in a
-- transaction, after a backup.

-- ---------------------------------------------------------------------------
-- Drugs
-- ---------------------------------------------------------------------------

-- Every drug penalty is -30 instead of -60 (the bonuses do not change).
UPDATE stat_modifier SET value = -30 WHERE value = -60;

-- ---------------------------------------------------------------------------
-- Implants
-- ---------------------------------------------------------------------------

-- Ninja, Polyvalent, Tireur d'élite, Oeil de lynx and Enragé go back to 9
-- levels (seed 027 had raised them to 10).
UPDATE implant SET level_max = 9 WHERE id IN (25, 26, 27, 28, 29);
DELETE FROM implant_value
WHERE implant_id IN (25, 26, 27, 28, 29) AND level = 10;

-- Peau d'acier: 2 protection score per level instead of health. Internal
-- stat: stored, neither shown nor used by the app yet.
DELETE FROM implant_attribute
WHERE implant_id = 16 AND attribute = 'health'::stat_property;

INSERT INTO implant_attribute (implant_id, attribute)
VALUES (16, 'protection'::stat_property)
ON CONFLICT (implant_id, attribute) DO NOTHING;

INSERT INTO implant_value (implant_id, level, value) VALUES
  (16, 1, 2), (16, 2, 4), (16, 3, 6), (16, 4, 8), (16, 5, 10),
  (16, 6, 12), (16, 7, 14), (16, 8, 16), (16, 9, 18), (16, 10, 20)
ON CONFLICT (implant_id, level) DO UPDATE SET value = EXCLUDED.value;

-- ---------------------------------------------------------------------------
-- Items
-- ---------------------------------------------------------------------------

-- Epée quantique: 320 integrity, no more strength penalty.
UPDATE item SET integrity = 320, updated_at = CURRENT_TIMESTAMP
WHERE id = '525';
DELETE FROM item_effect WHERE item_id = '525' AND value < 0;

-- Bottes gamma: +5 agility (the +1 speed stays).
INSERT INTO item_effect (item_id, property, value)
VALUES ('327', 'agility'::stat_property, 5)
ON CONFLICT (item_id, property) DO UPDATE SET value = EXCLUDED.value;

-- Gantelet du Juge: one-handed melee weapon, so the one-handed melee kits
-- fit it.
UPDATE item
SET type = '1handMelee'::item_type, hands = 1, updated_at = CURRENT_TIMESTAMP
WHERE id = '512';

-- ---------------------------------------------------------------------------
-- Kits
-- ---------------------------------------------------------------------------

UPDATE kit AS k
SET tech = v.tech, damage_bonus = v.damage_bonus,
    integrity_bonus = v.integrity_bonus, reach_bonus = v.reach_bonus,
    updated_at = CURRENT_TIMESTAMP
FROM (VALUES
  -- One-handed shot
  ('523', 200, 2, 0, 0),    -- Elfique: 200 tech instead of 0
  ('520', 100, 2, 0, 0),    -- Bullpup: +2 damage
  ('521', 100, -1, 0, 0),   -- D'entrainement: -1 damage, no more stats
  ('527', 60, 0, 25, 0),    -- Résistant: +25 integrity
  ('526', 100, 2, 0, 1),    -- Long: +2 damage, +1 reach (-9 agility stays)
  -- Two-handed melee
  ('514', 125, 3, 0, 0),    -- Orc
  ('515', 180, 0, 0, 0)     -- Rétropropulsé
) AS v(id, tech, damage_bonus, integrity_bonus, reach_bonus)
WHERE k.id = v.id;

-- D'entrainement (one-handed shot): +20 agility and -40 resistance removed.
DELETE FROM kit_effect WHERE kit_id = '521';
