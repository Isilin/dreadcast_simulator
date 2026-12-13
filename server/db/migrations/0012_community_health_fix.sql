-- Published health was 116 points too high: the app added a base +116 on top
-- of the race health, which already includes it (+380, seed 018). The app no
-- longer adds it (stamina keeps its +116), so the stats stored at publish time
-- lose those 116 points, and the vector and card stats that derive from them
-- follow.
UPDATE "community_build_content"
SET stats = jsonb_set(
  stats,
  '{health}',
  to_jsonb(round((stats ->> 'health')::NUMERIC - 116, 2))
)
WHERE stats ? 'health';--> statement-breakpoint
UPDATE "community_build_content"
SET stat_vec = private.community_stats_to_vec(stats);--> statement-breakpoint
UPDATE "community_build" cb
SET key_stats = private.community_key_stats(cb.specialization, c.stats)
FROM "community_build_content" c
WHERE c.publication_id = cb.id;
