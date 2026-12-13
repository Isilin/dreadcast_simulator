-- Monsieur Clone (implant 4) has 5 levels, not 10. It gives no stat, so
-- only its maximum level changes.
--
-- Replayable: 003 sets 10 again at each replay, this file then lowers it.
-- The production database does not replay seeds: run this file once there,
-- in a transaction, after a backup.

UPDATE implant SET level_max = 5 WHERE id = 4;
