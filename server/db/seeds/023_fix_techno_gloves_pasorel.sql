-- Catalogue fixes:
-- - Gants technologiques (509) and Gants techno sombres (595) only require
--   150 computing (INF): the 130 agility (AGI) prerequisite was wrong.
-- - Pasorel (drug 3) gives +20 engineering (ING), not +20 stealth (FUR);
--   its -60 perception stays.
--
-- Replayable: the earlier seeds insert the old rows again (ON CONFLICT DO
-- NOTHING), this file removes them each time. The production database does
-- not replay seeds: run this file once there, in a transaction, after a
-- backup.

DELETE FROM item_prerequisite
WHERE item_id IN ('509', '595') AND property = 'agility';

DELETE FROM stat_modifier
WHERE drug_id = '3' AND property = 'stealth';

INSERT INTO stat_modifier (drug_id, property, value)
VALUES ('3', 'engineering', 20)
ON CONFLICT (drug_id, property) DO UPDATE SET value = EXCLUDED.value;
