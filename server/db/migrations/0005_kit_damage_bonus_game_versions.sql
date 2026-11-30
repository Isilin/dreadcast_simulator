ALTER TABLE "kit" ADD COLUMN "damage_bonus" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "kit" ADD CONSTRAINT "valid_kit_damage_bonus" CHECK ((damage_bonus >= '-10'::integer) AND (damage_bonus <= 10));--> statement-breakpoint
-- Game versions follow Dreadcast's numbering: v15 was Dreadcast 4.15. The
-- foreign key of community_build has no ON UPDATE CASCADE: insert the new
-- code, move the builds, then drop the old one.
INSERT INTO game_version (code, label, released_at, is_current, created_at)
SELECT 'v4.15', 'Version 4.15', released_at, false,
  -- Strictly older than v4.17.2, even when both come from one transaction.
  created_at - interval '1 second'
FROM game_version WHERE code = 'v15'
ON CONFLICT (code) DO NOTHING;--> statement-breakpoint
UPDATE community_build SET game_version = 'v4.15' WHERE game_version = 'v15';--> statement-breakpoint
DELETE FROM game_version WHERE code = 'v15';--> statement-breakpoint
UPDATE game_version SET is_current = false WHERE is_current;--> statement-breakpoint
INSERT INTO game_version (code, label, released_at, is_current)
VALUES ('v4.17.2', 'Version 4.17.2', DATE '2026-11-30', true)
ON CONFLICT (code) DO UPDATE SET is_current = true;
