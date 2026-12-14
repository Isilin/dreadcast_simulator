-- Catalogue fixes after the December patch:
-- - Gantelet AXXXP (516) no longer slows its wearer: its speed penalty is
--   removed (its +40 robustness stays).
-- - Orc kit for two-handed melee weapons (514) needs 120 tech, not 125.
--
-- Replayable: the earlier seeds insert the old values again, this file sets
-- them back each time. The production database does not replay seeds: run
-- this file once there, in a transaction, after a backup.

DELETE FROM item_effect
WHERE item_id = '516' AND property = 'speed'::stat_property;

UPDATE kit SET tech = 120, updated_at = CURRENT_TIMESTAMP
WHERE id = '514';
