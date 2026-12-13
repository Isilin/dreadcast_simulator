-- December patch.
-- Armor, a stat of its own: Peau d'acier gives it (seed 028). It follows
-- initiative in the canonical stat order, so the Communauté stat vectors
-- grow from 21 to 22 values: publications already there get an armor of 0.
-- Kits can now add integrity (Résistant: +25) and reach (Long: +1) to their
-- item.
ALTER TYPE "public"."stat_property" ADD VALUE 'armor' BEFORE 'raceDamage';--> statement-breakpoint
ALTER TABLE "kit" ADD COLUMN "integrity_bonus" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "kit" ADD COLUMN "reach_bonus" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "kit" ADD CONSTRAINT "valid_kit_integrity_bonus" CHECK ((integrity_bonus >= '-100'::integer) AND (integrity_bonus <= 100));--> statement-breakpoint
ALTER TABLE "kit" ADD CONSTRAINT "valid_kit_reach_bonus" CHECK ((reach_bonus >= '-5'::integer) AND (reach_bonus <= 5));--> statement-breakpoint
ALTER TABLE "community_build_content" DROP CONSTRAINT "valid_community_build_content_stat_vec";--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.community_stat_keys() RETURNS text[]
LANGUAGE sql IMMUTABLE
SET search_path TO ''
AS $$
  SELECT ARRAY[
    'strength', 'agility', 'robustness', 'perception', 'stealth',
    'computing', 'medicine', 'engineering', 'health', 'stamina',
    'integrity', 'speed', 'initiative', 'armor', 'raceDamage', 'hitRating',
    'teamHeal', 'cacDamage', 'criticalCacChance', 'criticalCacDamage',
    'hitDamages', 'criticalHitDamage'
  ]::TEXT[];
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.community_stat_scale_floors() RETURNS double precision[]
LANGUAGE sql IMMUTABLE
SET search_path TO ''
AS $$
  -- Same order as private.community_stat_keys().
  SELECT ARRAY[
    15, 15, 15, 15, 15, 15, 15, 15, -- skills
    50, 50,                         -- health, stamina
    10, 5, 5, 5,                    -- max integrity, speed, initiative, armor
    5, 5, 5,                        -- race damage, hit rating, team heal
    5, 5, 5, 5, 5                   -- melee / shot damage and criticals
  ]::DOUBLE PRECISION[];
$$;
--> statement-breakpoint
UPDATE "community_build_content"
SET
  stats = stats || jsonb_build_object('armor', 0),
  stat_vec = private.community_stats_to_vec(stats || jsonb_build_object('armor', 0))
WHERE NOT stats ? 'armor';--> statement-breakpoint
ALTER TABLE "community_build_content" ADD CONSTRAINT "valid_community_build_content_stat_vec" CHECK (array_length(stat_vec, 1) = 22);--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.community_similar_to_vec(p_vec double precision[], p_exclude_ids uuid[], p_game_version text, p_limit integer) RETURNS TABLE(publication_id uuid, similarity double precision)
LANGUAGE sql STABLE
SET search_path TO ''
AS $$
  WITH version AS (
    SELECT CASE
      WHEN p_game_version = '*' THEN NULL
      ELSE coalesce(p_game_version, private.current_game_version())
    END AS code
  ),
  pool AS (
    SELECT c.publication_id, c.stat_vec, cb.author_id
    FROM public.community_build_content c
    JOIN public.community_build cb ON cb.id = c.publication_id
    CROSS JOIN version v
    WHERE v.code IS NULL OR cb.game_version = v.code
  ),
  floors AS (
    SELECT f.value AS floor_value, f.ord::INTEGER AS dim
    FROM unnest(private.community_stat_scale_floors()) WITH ORDINALITY AS f(value, ord)
  ),
  dims AS (
    SELECT
      fl.dim,
      avg(p.stat_vec[fl.dim]) AS mu,
      greatest(coalesce(stddev_pop(p.stat_vec[fl.dim]), 0), fl.floor_value) AS sigma
    FROM pool p
    CROSS JOIN floors fl
    GROUP BY fl.dim, fl.floor_value
  ),
  scored AS (
    SELECT
      p.publication_id,
      sum(
        ((p.stat_vec[d.dim] - d.mu) / d.sigma)
        * ((p_vec[d.dim] - d.mu) / d.sigma)
      ) AS dot,
      sqrt(sum(power((p.stat_vec[d.dim] - d.mu) / d.sigma, 2))) AS pool_norm,
      sqrt(sum(power((p_vec[d.dim] - d.mu) / d.sigma, 2))) AS target_norm
    FROM pool p
    CROSS JOIN dims d
    WHERE p.author_id IS DISTINCT FROM private.user_id()
      AND NOT (p.publication_id = ANY (coalesce(p_exclude_ids, '{}'::UUID[])))
    GROUP BY p.publication_id
  )
  SELECT
    s.publication_id,
    CASE
      WHEN s.pool_norm = 0 OR s.target_norm = 0 THEN 0
      ELSE s.dot / (s.pool_norm * s.target_norm)
    END AS similarity
  FROM scored s
  WHERE p_vec IS NOT NULL
    AND array_length(p_vec, 1) = 22
  ORDER BY similarity DESC, s.publication_id
  LIMIT least(greatest(coalesce(p_limit, 12), 1), 50);
$$;
