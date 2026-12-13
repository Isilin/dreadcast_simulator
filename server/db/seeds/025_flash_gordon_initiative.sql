-- Flash Gordon (implant 10) now has 10 levels and gives 3 initiative per
-- level, instead of 1 speed per level over 2 levels. The initiative stat
-- comes from migration 0010.
--
-- Replayable: 003 and 004 set the old implant again at each replay, this
-- file then updates it. The production database does not replay seeds: run
-- this file once there, in a transaction, after a backup.

UPDATE implant SET level_max = 10 WHERE id = 10;

DELETE FROM implant_attribute
WHERE implant_id = 10 AND attribute = 'speed'::stat_property;

INSERT INTO implant_attribute (implant_id, attribute)
VALUES (10, 'initiative'::stat_property)
ON CONFLICT (implant_id, attribute) DO NOTHING;

INSERT INTO implant_value (implant_id, level, value) VALUES
  (10, 1, 3), (10, 2, 6), (10, 3, 9), (10, 4, 12), (10, 5, 15),
  (10, 6, 18), (10, 7, 21), (10, 8, 24), (10, 9, 27), (10, 10, 30)
ON CONFLICT (implant_id, level) DO UPDATE SET value = EXCLUDED.value;
