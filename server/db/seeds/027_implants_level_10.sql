-- The implants capped at 9 levels (Ninja, Polyvalent, Tireur d'élite, Oeil de
-- lynx, Enragé) now have 10. Level 10 follows each one's linear progression.
--
-- Replayable: 003 sets 9 again at each replay, this file then raises it; the
-- level 10 values are upserted. The production database does not replay
-- seeds: run this file once there, in a transaction, after a backup.

UPDATE implant SET level_max = 10 WHERE id IN (25, 26, 27, 28, 29);

INSERT INTO implant_value (implant_id, level, value) VALUES
  (25, 10, 0.2), -- Ninja: +0.02 CaC damage per level
  (26, 10, 30),  -- Polyvalent: +3 to each skill per level
  (27, 10, 1),   -- Tireur d'élite: +0.1 shot critical damage per level
  (28, 10, 0.2), -- Oeil de lynx: +0.02 shot damage per level
  (29, 10, 1)    -- Enragé: +0.1 CaC critical damage per level
ON CONFLICT (implant_id, level) DO UPDATE SET value = EXCLUDED.value;
