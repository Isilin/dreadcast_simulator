-- Boite à outils (402): its tech and integrity were wrong (0 and 70); the
-- game has 160 tech (room for kits) and 80 integrity.
--
-- Replayable. The production database does not replay seeds: run this file
-- once there, in a transaction, after a backup.
UPDATE item SET tech = 160, integrity = 80 WHERE id = '402';
