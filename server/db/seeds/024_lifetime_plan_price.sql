-- The lifetime plan costs 1 200 000 credits instead of 800 000, about 2.7
-- times the 12-year plan. Subscriptions already granted keep the price they
-- were granted at.
--
-- Replayable: 017 sets the old price again at each replay, this file then
-- raises it. The production database does not replay seeds: run this file
-- once there, in a transaction, after a backup.

UPDATE subscription_plan
SET price_cents = 1200000
WHERE code = 'lifetime';
