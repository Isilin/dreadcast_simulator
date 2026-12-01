-- Sign-in moves to dc-auth (https://dc-auth.isilinbn.fr, OpenID Connect).
-- A player is now identified by the id of their Dreadcast character (5
-- digits), dc-auth's login: `player` replaces the Supabase-era auth.users
-- (email + password), and every reference to a user becomes that id. The
-- policies read the caller from `app.user_id` / `app.role`, set by the
-- server in each transaction (server/db/client.ts), through
-- private.user_id() / private.is_admin(). The auth shim (auth.users,
-- auth.uid(), auth.jwt(), auth.role()) and user_profile (pseudo: the name
-- of the character now) go away.
--
-- Accounts of the old sign-in: the production ones are mapped below to
-- their character; judson is dropped with its data. Any other account is a
-- test account (preview database) and is dropped too, unless it uses the
-- production domain (@imperium.dc): then the migration stops, since a real
-- account would be missing from the mapping.

-- 1. Players ------------------------------------------------------------------

CREATE TABLE "player" (
	"dreadcast_id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"role" text DEFAULT 'user' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone,
	CONSTRAINT "valid_player_dreadcast_id" CHECK (dreadcast_id ~ '^[0-9]{5}$'::text),
	CONSTRAINT "valid_player_name" CHECK ((char_length(btrim(name)) >= 1) AND (char_length(name) <= 80)),
	CONSTRAINT "valid_player_role" CHECK (role = ANY (ARRAY['admin'::text, 'user'::text]))
);
--> statement-breakpoint
ALTER TABLE "player" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON "player" FROM anon;
--> statement-breakpoint
REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON "player" FROM authenticated;
--> statement-breakpoint
CREATE TEMPORARY TABLE "player_mapping" (
	"email" text PRIMARY KEY,
	"dreadcast_id" text NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL
) ON COMMIT DROP;
--> statement-breakpoint
INSERT INTO "player_mapping" ("email", "dreadcast_id", "name", "role") VALUES
	('pelagia.nomura@imperium.dc', '76113', 'Pelagia', 'admin'),
	('claudia.septima@imperium.dc', '77821', 'Claudia', 'user'),
	('riley.fedorova@imperium.dc', '67037', 'Riley', 'user'),
	('darlene.kessler@imperium.dc', '76080', 'Darlene', 'user'),
	('aexe.lenore@imperium.dc', '71190', 'Aexe', 'user'),
	('omen.saeji@imperium.dc', '01609', 'Omen', 'user'),
	('ollivia.astra@imperium.dc', '78238', 'Ollivia', 'user');
--> statement-breakpoint
DO $$
DECLARE
  v_missing text;
BEGIN
  SELECT string_agg(u.email, ', ' ORDER BY u.email)
  INTO v_missing
  FROM auth.users u
  WHERE lower(u.email) LIKE '%@imperium.dc'
    AND lower(u.email) <> 'judson@imperium.dc'
    AND NOT EXISTS (
      SELECT 1 FROM player_mapping m WHERE m.email = lower(u.email)
    );
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Comptes sans personnage Dreadcast : %', v_missing;
  END IF;
END
$$;
--> statement-breakpoint
-- Every account outside the mapping goes, with its data (cascade). The
-- validator of a subscription has no cascade: forgotten first.
UPDATE subscription s SET validated_by = NULL
WHERE s.validated_by IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM auth.users u
    JOIN player_mapping m ON m.email = lower(u.email)
    WHERE u.id = s.validated_by
  );
--> statement-breakpoint
DELETE FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM player_mapping m WHERE m.email = lower(u.email)
);
--> statement-breakpoint
INSERT INTO "player" ("dreadcast_id", "name", "role", "created_at", "last_seen_at")
SELECT m.dreadcast_id, m.name, m.role, coalesce(u.created_at, now()), u.last_sign_in_at
FROM auth.users u
JOIN player_mapping m ON m.email = lower(u.email);
--> statement-breakpoint
-- Old user id -> Dreadcast id, read while the columns change type.
CREATE TEMPORARY TABLE "player_id_map" ON COMMIT DROP AS
SELECT u.id AS "user_id", m.dreadcast_id
FROM auth.users u
JOIN player_mapping m ON m.email = lower(u.email);
--> statement-breakpoint
CREATE FUNCTION pg_temp.dreadcast_id_of(p_user_id uuid) RETURNS text
LANGUAGE sql STABLE
AS $$
  SELECT dreadcast_id FROM pg_temp.player_id_map WHERE user_id = p_user_id
$$;
--> statement-breakpoint

-- 2. Caller of the transaction -----------------------------------------------

-- Dreadcast id of the signed-in caller (null for guests).
CREATE FUNCTION private.user_id() RETURNS text
LANGUAGE sql STABLE
SET search_path TO ''
AS $$
  SELECT nullif(current_setting('app.user_id', true), '')
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.is_admin() RETURNS boolean
LANGUAGE sql STABLE
SET search_path TO ''
AS $$
  SELECT coalesce(current_setting('app.role', true) = 'admin', false)
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION private.user_id() FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION private.user_id() TO authenticated;
--> statement-breakpoint

-- 3. Policies and helpers on the old ids go first (they hold the columns) ----

DROP POLICY "Allow user read own builds" ON "build";
--> statement-breakpoint
DROP POLICY "Allow user upsert own builds" ON "build";
--> statement-breakpoint
DROP POLICY "Allow user update own builds" ON "build";
--> statement-breakpoint
DROP POLICY "Allow user delete own builds" ON "build";
--> statement-breakpoint
DROP POLICY "Allow user read own subscriptions" ON "subscription";
--> statement-breakpoint
DROP POLICY "Allow user create own pending subscriptions" ON "subscription";
--> statement-breakpoint
DROP POLICY "Allow user cancel own pending subscriptions" ON "subscription";
--> statement-breakpoint
DROP POLICY "Allow admin validate subscriptions" ON "subscription";
--> statement-breakpoint
DROP POLICY "Allow read subscription_plan to authenticated users" ON "subscription_plan";
--> statement-breakpoint
DROP POLICY "Allow author delete community builds" ON "community_build";
--> statement-breakpoint
DROP POLICY "Allow subscriber or author read community content" ON "community_build_content";
--> statement-breakpoint
DROP POLICY "Allow subscriber read community reviews" ON "community_review";
--> statement-breakpoint
DROP POLICY "Allow subscriber create community reviews" ON "community_review";
--> statement-breakpoint
DROP POLICY "Allow reviewer update community reviews" ON "community_review";
--> statement-breakpoint
DROP POLICY "Allow reviewer delete community reviews" ON "community_review";
--> statement-breakpoint
DROP POLICY "Allow user read own favorites" ON "community_favorite";
--> statement-breakpoint
DROP POLICY "Allow subscriber create own favorites" ON "community_favorite";
--> statement-breakpoint
DROP POLICY "Allow user delete own favorites" ON "community_favorite";
--> statement-breakpoint
DROP TRIGGER "trg_subscription_normalize_insert" ON "subscription";
--> statement-breakpoint
DROP FUNCTION private.subscription_normalize_insert();
--> statement-breakpoint
-- Signatures or result columns change: recreated below.
DROP FUNCTION public.community_get_preview(uuid);
--> statement-breakpoint
DROP FUNCTION public.community_search(text, text[], numeric, public.race_type[], text[], public.item_type[], boolean, text, jsonb, text[], text[], text[], uuid, boolean, uuid[], text, integer, integer);
--> statement-breakpoint
DROP TABLE "user_profile";
--> statement-breakpoint
DROP FUNCTION private.has_pseudo();
--> statement-breakpoint
-- Sessions of the old sign-in: everyone signs in again through dc-auth.
DROP TABLE "private"."session";
--> statement-breakpoint

-- 4. User references become Dreadcast ids -------------------------------------

ALTER TABLE "build" DROP CONSTRAINT "build_user_id_fkey";
--> statement-breakpoint
ALTER TABLE "build" ALTER COLUMN "user_id" SET DATA TYPE text USING pg_temp.dreadcast_id_of("user_id");
--> statement-breakpoint
ALTER TABLE "build" ADD CONSTRAINT "build_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."player"("dreadcast_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Pending requests of the old flow were never paid: they go.
DELETE FROM "subscription" WHERE "status" = 'pending';
--> statement-breakpoint
ALTER TABLE "subscription" DROP CONSTRAINT "subscription_user_id_fkey";
--> statement-breakpoint
ALTER TABLE "subscription" DROP CONSTRAINT "subscription_validated_by_fkey";
--> statement-breakpoint
ALTER TABLE "subscription" DROP CONSTRAINT "valid_subscription_status";
--> statement-breakpoint
ALTER TABLE "subscription" DROP CONSTRAINT "valid_subscription_validation_fields";
--> statement-breakpoint
ALTER TABLE "subscription" ALTER COLUMN "user_id" SET DATA TYPE text USING pg_temp.dreadcast_id_of("user_id");
--> statement-breakpoint
ALTER TABLE "subscription" ADD COLUMN "granted_at" timestamp with time zone DEFAULT now() NOT NULL;
--> statement-breakpoint
ALTER TABLE "subscription" ADD COLUMN "granted_by" text;
--> statement-breakpoint
UPDATE "subscription"
SET "granted_at" = coalesce("validated_at", "created_at", "starts_at"),
    "granted_by" = pg_temp.dreadcast_id_of("validated_by");
--> statement-breakpoint
DROP INDEX IF EXISTS "idx_subscription_validated_by";
--> statement-breakpoint
ALTER TABLE "subscription" DROP COLUMN "status";
--> statement-breakpoint
ALTER TABLE "subscription" DROP COLUMN "validated_at";
--> statement-breakpoint
ALTER TABLE "subscription" DROP COLUMN "validated_by";
--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."player"("dreadcast_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "public"."player"("dreadcast_id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "community_build" DROP CONSTRAINT "community_build_author_id_fkey";
--> statement-breakpoint
ALTER TABLE "community_build" ALTER COLUMN "author_id" SET DATA TYPE text USING pg_temp.dreadcast_id_of("author_id");
--> statement-breakpoint
ALTER TABLE "community_build" ADD CONSTRAINT "community_build_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."player"("dreadcast_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "community_build_content" DROP CONSTRAINT "community_build_content_author_id_fkey";
--> statement-breakpoint
ALTER TABLE "community_build_content" ALTER COLUMN "author_id" SET DATA TYPE text USING pg_temp.dreadcast_id_of("author_id");
--> statement-breakpoint
ALTER TABLE "community_build_content" ADD CONSTRAINT "community_build_content_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."player"("dreadcast_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "community_review" DROP CONSTRAINT "community_review_reviewer_id_fkey";
--> statement-breakpoint
ALTER TABLE "community_review" ALTER COLUMN "reviewer_id" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "community_review" ALTER COLUMN "reviewer_id" SET DATA TYPE text USING pg_temp.dreadcast_id_of("reviewer_id");
--> statement-breakpoint
ALTER TABLE "community_review" ALTER COLUMN "reviewer_id" SET DEFAULT private.user_id();
--> statement-breakpoint
ALTER TABLE "community_review" ADD CONSTRAINT "community_review_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "public"."player"("dreadcast_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "community_favorite" DROP CONSTRAINT "community_favorite_user_id_fkey";
--> statement-breakpoint
ALTER TABLE "community_favorite" ALTER COLUMN "user_id" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "community_favorite" ALTER COLUMN "user_id" SET DATA TYPE text USING pg_temp.dreadcast_id_of("user_id");
--> statement-breakpoint
ALTER TABLE "community_favorite" ALTER COLUMN "user_id" SET DEFAULT private.user_id();
--> statement-breakpoint
ALTER TABLE "community_favorite" ADD CONSTRAINT "community_favorite_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."player"("dreadcast_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Sessions of dc-auth's client (sessionTableSql of @isilin/dc-auth-client).
CREATE TABLE "private"."session" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"subject" text NOT NULL,
	"id_token" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "private"."session" ADD CONSTRAINT "session_user_id_player_dreadcast_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."player"("dreadcast_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "session_subject_idx" ON "private"."session" USING btree ("subject");
--> statement-breakpoint
CREATE INDEX "session_expires_at_idx" ON "private"."session" USING btree ("expires_at");
--> statement-breakpoint
REVOKE ALL ON "private"."session" FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- The Supabase-era shim: nothing refers to it any more.
DROP SCHEMA "auth" CASCADE;
--> statement-breakpoint

-- 5. Subscriptions are granted by admins --------------------------------------

ALTER TABLE "subscription_plan" ADD COLUMN "purchase_url" text DEFAULT 'https://k-link.kessler.industries/boutique/mes-boutiques/cmn8hq6z4003xpn08fkrl8n3l' NOT NULL;
--> statement-breakpoint
ALTER TABLE "subscription_plan" ALTER COLUMN "purchase_url" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "subscription_plan" ADD CONSTRAINT "valid_subscription_plan_purchase_url" CHECK ((purchase_url ~ '^https://[^[:space:]]+$'::text) AND (char_length(purchase_url) <= 500));
--> statement-breakpoint
-- Admins edit the shop link only.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON "subscription_plan" FROM anon, authenticated;
--> statement-breakpoint
GRANT UPDATE ("purchase_url", "updated_at") ON "subscription_plan" TO authenticated;
--> statement-breakpoint
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON "subscription" FROM anon, authenticated;
--> statement-breakpoint
REVOKE SELECT ON "subscription" FROM anon;
--> statement-breakpoint
GRANT INSERT, DELETE ON "subscription" TO authenticated;
--> statement-breakpoint
-- Active: started and not over (a renewal may start later).
CREATE OR REPLACE FUNCTION private.has_active_subscription() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscription s
    WHERE s.user_id = private.user_id()
      AND s.starts_at <= now()
      AND s.ends_at >= now()
  );
$$;
--> statement-breakpoint

-- 6. Policies ------------------------------------------------------------------

CREATE POLICY "Allow authenticated read players" ON "player" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);
--> statement-breakpoint
CREATE POLICY "Allow admin create players" ON "player" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((( SELECT private.is_admin() AS is_admin) AND (role = 'user'::text)));
--> statement-breakpoint
CREATE POLICY "Allow user read own builds" ON "build" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((( SELECT private.user_id() AS user_id) = user_id));
--> statement-breakpoint
CREATE POLICY "Allow user upsert own builds" ON "build" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((( SELECT private.user_id() AS user_id) = user_id));
--> statement-breakpoint
CREATE POLICY "Allow user update own builds" ON "build" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((( SELECT private.user_id() AS user_id) = user_id)) WITH CHECK ((( SELECT private.user_id() AS user_id) = user_id));
--> statement-breakpoint
CREATE POLICY "Allow user delete own builds" ON "build" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((( SELECT private.user_id() AS user_id) = user_id));
--> statement-breakpoint
CREATE POLICY "Allow read subscription_plan to authenticated users" ON "subscription_plan" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);
--> statement-breakpoint
CREATE POLICY "Allow admin update subscription_plan" ON "subscription_plan" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (( SELECT private.is_admin() AS is_admin)) WITH CHECK (( SELECT private.is_admin() AS is_admin));
--> statement-breakpoint
CREATE POLICY "Allow user read own subscriptions" ON "subscription" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((( SELECT private.user_id() AS user_id) = user_id) OR ( SELECT private.is_admin() AS is_admin)));
--> statement-breakpoint
CREATE POLICY "Allow admin grant subscriptions" ON "subscription" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((( SELECT private.is_admin() AS is_admin) AND (granted_by = ( SELECT private.user_id() AS user_id))));
--> statement-breakpoint
CREATE POLICY "Allow admin revoke subscriptions" ON "subscription" AS PERMISSIVE FOR DELETE TO "authenticated" USING (( SELECT private.is_admin() AS is_admin));
--> statement-breakpoint
CREATE POLICY "Allow author delete community builds" ON "community_build" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((author_id = ( SELECT private.user_id() AS user_id)));
--> statement-breakpoint
CREATE POLICY "Allow subscriber or author read community content" ON "community_build_content" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((author_id = ( SELECT private.user_id() AS user_id)) OR ( SELECT private.has_active_subscription() AS has_active_subscription)));
--> statement-breakpoint
CREATE POLICY "Allow subscriber read community reviews" ON "community_review" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((( SELECT private.has_active_subscription() AS has_active_subscription) OR (reviewer_id = ( SELECT private.user_id() AS user_id)) OR private.is_publication_author(publication_id)));
--> statement-breakpoint
CREATE POLICY "Allow subscriber create community reviews" ON "community_review" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((reviewer_id = ( SELECT private.user_id() AS user_id)) AND ( SELECT private.has_active_subscription() AS has_active_subscription) AND (NOT private.is_publication_author(publication_id))));
--> statement-breakpoint
CREATE POLICY "Allow reviewer update community reviews" ON "community_review" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((reviewer_id = ( SELECT private.user_id() AS user_id))) WITH CHECK (((reviewer_id = ( SELECT private.user_id() AS user_id)) AND ( SELECT private.has_active_subscription() AS has_active_subscription)));
--> statement-breakpoint
CREATE POLICY "Allow reviewer delete community reviews" ON "community_review" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((reviewer_id = ( SELECT private.user_id() AS user_id)));
--> statement-breakpoint
CREATE POLICY "Allow user read own favorites" ON "community_favorite" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((user_id = ( SELECT private.user_id() AS user_id)));
--> statement-breakpoint
CREATE POLICY "Allow subscriber create own favorites" ON "community_favorite" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((user_id = ( SELECT private.user_id() AS user_id)) AND ( SELECT private.has_active_subscription() AS has_active_subscription)));
--> statement-breakpoint
CREATE POLICY "Allow user delete own favorites" ON "community_favorite" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((user_id = ( SELECT private.user_id() AS user_id)));
--> statement-breakpoint

-- 7. Functions on the caller -----------------------------------------------------

CREATE OR REPLACE FUNCTION private.is_publication_author(p_publication_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.community_build cb
    WHERE cb.id = p_publication_id
      AND cb.author_id = private.user_id()
  );
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.owns_build(p_build_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.build b
    WHERE b.id = p_build_id
      AND b.user_id = private.user_id()
  );
$$;
--> statement-breakpoint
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
    AND array_length(p_vec, 1) = 20
  ORDER BY similarity DESC, s.publication_id
  LIMIT least(greatest(coalesce(p_limit, 12), 1), 50);
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.community_for_you(p_limit integer DEFAULT 12) RETURNS TABLE(publication_id uuid, similarity double precision)
LANGUAGE sql STABLE
SET search_path TO ''
AS $$
  WITH signals AS (
    SELECT c.publication_id, c.stat_vec
    FROM public.community_build_content c
    WHERE c.author_id = private.user_id()
    UNION
    SELECT c.publication_id, c.stat_vec
    FROM public.community_favorite f
    JOIN public.community_build_content c ON c.publication_id = f.publication_id
    WHERE f.user_id = private.user_id()
    UNION
    SELECT c.publication_id, c.stat_vec
    FROM public.community_review r
    JOIN public.community_build_content c ON c.publication_id = r.publication_id
    WHERE r.reviewer_id = private.user_id()
      AND r.stars >= 4
  ),
  centroid AS (
    SELECT array_agg(x.mean ORDER BY x.dim) AS vec
    FROM (
      SELECT d.dim, avg(s.stat_vec[d.dim]) AS mean
      FROM signals s
      CROSS JOIN generate_series(1, 20) AS d(dim)
      GROUP BY d.dim
    ) x
  )
  SELECT s.publication_id, s.similarity
  FROM centroid ce
  CROSS JOIN LATERAL private.community_similar_to_vec(
    ce.vec,
    (SELECT array_agg(sg.publication_id) FROM signals sg),
    NULL,
    p_limit
  ) s
  WHERE ce.vec IS NOT NULL;
$$;
--> statement-breakpoint
-- SECURITY DEFINER: guests read the preview of a shared link, and players
-- are not readable by anon.
CREATE FUNCTION public.community_get_preview(p_id uuid) RETURNS TABLE(id uuid, title text, description text, specialization text, detected_specialization text, game_version text, race public.race_type, gender text, weapon_types public.item_type[], has_heal_weapon boolean, key_stats jsonb, rating_count integer, rating_avg numeric, published_at timestamp with time zone, content_updated_at timestamp with time zone, author_id text, author_name text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT
    cb.id,
    cb.title,
    cb.description,
    cb.specialization,
    cb.detected_specialization,
    cb.game_version,
    cb.race,
    cb.gender,
    cb.weapon_types,
    cb.has_heal_weapon,
    cb.key_stats,
    cb.rating_count,
    cb.rating_avg,
    cb.published_at,
    cb.content_updated_at,
    pl.dreadcast_id,
    pl.name
  FROM public.community_build cb
  JOIN public.player pl ON pl.dreadcast_id = cb.author_id
  WHERE cb.id = p_id;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.community_get_preview(uuid) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.community_get_preview(uuid) TO anon, authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.community_publish(p_slot integer, p_title text, p_description text, p_specialization text, p_detected_specialization text, p_stats jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_user_id TEXT := private.user_id();
  v_build_id UUID;
  v_build_snapshot JSONB;
  v_snapshot JSONB;
  v_stats JSONB;
  v_facets RECORD;
  v_title TEXT;
  v_description TEXT;
  v_specialization TEXT;
  v_detected TEXT;
  v_publication_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION USING MESSAGE = 'NOT_AUTHENTICATED';
  END IF;

  IF NOT private.has_active_subscription() THEN
    RAISE EXCEPTION USING MESSAGE = 'SUBSCRIPTION_REQUIRED';
  END IF;

  v_title := private.community_normalize_title(p_title);
  v_description := private.community_normalize_description(p_description);
  v_specialization := private.community_check_specialization(p_specialization);
  v_detected := private.community_check_specialization(p_detected_specialization);
  v_stats := private.community_validate_stats(p_stats);

  IF p_slot IS NULL OR p_slot < 1 THEN
    RAISE EXCEPTION USING MESSAGE = 'BUILD_NOT_FOUND';
  END IF;

  SELECT b.id, b.snapshot
  INTO v_build_id, v_build_snapshot
  FROM public.build b
  WHERE b.user_id = v_user_id
  ORDER BY b.created_at ASC, b.id ASC
  OFFSET p_slot - 1
  LIMIT 1;

  IF v_build_id IS NULL THEN
    RAISE EXCEPTION USING MESSAGE = 'BUILD_NOT_FOUND';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.community_build cb WHERE cb.source_build_id = v_build_id
  ) THEN
    RAISE EXCEPTION USING MESSAGE = 'ALREADY_PUBLISHED';
  END IF;

  v_snapshot := private.community_normalize_snapshot(v_build_snapshot);
  SELECT * INTO v_facets FROM private.community_derive_facets(v_snapshot);

  BEGIN
    INSERT INTO public.community_build (
      author_id,
      source_build_id,
      title,
      description,
      specialization,
      detected_specialization,
      game_version,
      race,
      gender,
      weapon_types,
      has_heal_weapon,
      key_stats
    )
    VALUES (
      v_user_id,
      v_build_id,
      v_title,
      v_description,
      v_specialization,
      v_detected,
      private.current_game_version(),
      v_facets.race,
      v_facets.gender,
      v_facets.weapon_types,
      v_facets.has_heal_weapon,
      private.community_key_stats(v_specialization, v_stats)
    )
    RETURNING id INTO v_publication_id;
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION USING MESSAGE = 'ALREADY_PUBLISHED';
  END;

  INSERT INTO public.community_build_content (
    publication_id,
    author_id,
    snapshot,
    stats,
    stat_vec,
    item_ids,
    kit_ids,
    implant_names,
    drug_id
  )
  VALUES (
    v_publication_id,
    v_user_id,
    v_snapshot,
    v_stats,
    private.community_stats_to_vec(v_stats),
    v_facets.item_ids,
    v_facets.kit_ids,
    v_facets.implant_names,
    v_facets.drug_id
  );

  RETURN v_publication_id;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION public.community_search(
  p_query text DEFAULT NULL::text,
  p_specializations text[] DEFAULT NULL::text[],
  p_min_rating numeric DEFAULT NULL::numeric,
  p_races public.race_type[] DEFAULT NULL::public.race_type[],
  p_genders text[] DEFAULT NULL::text[],
  p_weapon_types public.item_type[] DEFAULT NULL::public.item_type[],
  p_heal_only boolean DEFAULT false,
  p_game_version text DEFAULT NULL::text,
  p_stat_min jsonb DEFAULT NULL::jsonb,
  p_implants text[] DEFAULT NULL::text[],
  p_drug_ids text[] DEFAULT NULL::text[],
  p_item_ids text[] DEFAULT NULL::text[],
  p_author_id text DEFAULT NULL::text,
  p_favorites_only boolean DEFAULT false,
  p_ids uuid[] DEFAULT NULL::uuid[],
  p_sort text DEFAULT 'trending'::text,
  p_limit integer DEFAULT 24,
  p_offset integer DEFAULT 0
) RETURNS TABLE(id uuid, title text, description text, specialization text, detected_specialization text, game_version text, race public.race_type, gender text, weapon_types public.item_type[], has_heal_weapon boolean, key_stats jsonb, rating_count integer, rating_avg numeric, published_at timestamp with time zone, content_updated_at timestamp with time zone, author_id text, author_name text, stats jsonb, is_mine boolean, is_favorite boolean, bayes_score numeric, trend_score double precision, total_count bigint)
LANGUAGE sql STABLE
SET search_path TO ''
AS $$
  WITH params AS (
    SELECT
      CASE
        WHEN p_game_version = '*' THEN NULL
        ELSE coalesce(p_game_version, private.current_game_version())
      END AS version,
      nullif(btrim(lower(coalesce(p_query, ''))), '') AS query,
      least(greatest(coalesce(p_limit, 24), 1), 50) AS page_limit,
      greatest(coalesce(p_offset, 0), 0) AS page_offset,
      coalesce(p_sort, 'trending') AS sort
  ),
  filtered AS (
    SELECT
      cb.*,
      pl.name AS author_name,
      c.stats AS content_stats,
      (cb.author_id = private.user_id()) AS is_mine,
      EXISTS (
        SELECT 1
        FROM public.community_favorite f
        WHERE f.publication_id = cb.id
          AND f.user_id = private.user_id()
      ) AS is_favorite,
      -- Moyenne bayesienne : 5 votes fictifs a 3 etoiles (a priori neutre).
      -- Un a priori egal a la moyenne globale classerait un build jamais
      -- note au niveau des mieux notes tant que les notes sont rares.
      round((5 * 3 + cb.rating_sum)::NUMERIC / (5 + cb.rating_count), 4)
        AS bayes_score,
      coalesce(t.score, 0) AS trend_score
    FROM public.community_build cb
    CROSS JOIN params p
    JOIN public.player pl ON pl.dreadcast_id = cb.author_id
    LEFT JOIN public.community_build_content c ON c.publication_id = cb.id
    LEFT JOIN private.community_trend_scores() t ON t.publication_id = cb.id
    WHERE (p.version IS NULL OR cb.game_version = p.version)
      AND (p_ids IS NULL OR cb.id = ANY (p_ids))
      AND (
        p.query IS NULL
        OR lower(cb.title) LIKE '%' || private.escape_like(p.query) || '%'
        OR lower(pl.name) LIKE '%' || private.escape_like(p.query) || '%'
        OR cb.author_id = p.query
      )
      AND (
        p_specializations IS NULL
        OR cardinality(p_specializations) = 0
        OR cb.specialization = ANY (p_specializations)
      )
      AND (p_min_rating IS NULL OR cb.rating_avg >= p_min_rating)
      AND (
        p_races IS NULL
        OR cardinality(p_races) = 0
        OR cb.race = ANY (p_races)
      )
      AND (
        p_genders IS NULL
        OR cardinality(p_genders) = 0
        OR cb.gender = ANY (p_genders)
      )
      AND (
        p_weapon_types IS NULL
        OR cardinality(p_weapon_types) = 0
        OR cb.weapon_types && p_weapon_types
      )
      AND (NOT coalesce(p_heal_only, false) OR cb.has_heal_weapon)
      AND (p_author_id IS NULL OR cb.author_id = p_author_id)
      AND (
        NOT coalesce(p_favorites_only, false)
        OR EXISTS (
          SELECT 1
          FROM public.community_favorite f
          WHERE f.publication_id = cb.id
            AND f.user_id = private.user_id()
        )
      )
      -- Filtres avances : exigent le contenu (abonne ou auteur).
      AND (
        p_stat_min IS NULL
        OR NOT EXISTS (
          SELECT 1
          FROM jsonb_each_text(p_stat_min) AS m(key, value)
          WHERE coalesce((c.stats ->> m.key)::NUMERIC, -1e9) < m.value::NUMERIC
        )
      )
      AND (
        p_implants IS NULL
        OR cardinality(p_implants) = 0
        OR c.implant_names @> p_implants
      )
      AND (
        p_drug_ids IS NULL
        OR cardinality(p_drug_ids) = 0
        OR c.drug_id = ANY (p_drug_ids)
      )
      AND (
        p_item_ids IS NULL
        OR cardinality(p_item_ids) = 0
        OR c.item_ids @> p_item_ids
      )
  )
  SELECT
    f.id,
    f.title,
    f.description,
    f.specialization,
    f.detected_specialization,
    f.game_version,
    f.race,
    f.gender,
    f.weapon_types,
    f.has_heal_weapon,
    f.key_stats,
    f.rating_count,
    f.rating_avg,
    f.published_at,
    f.content_updated_at,
    f.author_id,
    f.author_name,
    f.content_stats,
    f.is_mine,
    f.is_favorite,
    f.bayes_score,
    f.trend_score,
    count(*) OVER () AS total_count
  FROM filtered f
  CROSS JOIN params p
  ORDER BY
    CASE WHEN p.sort = 'top' THEN f.bayes_score END DESC NULLS LAST,
    CASE WHEN p.sort = 'top' THEN f.rating_count END DESC NULLS LAST,
    CASE WHEN p.sort = 'most_reviewed' THEN f.rating_count END DESC NULLS LAST,
    CASE WHEN p.sort = 'recent' THEN f.published_at END DESC NULLS LAST,
    CASE WHEN p.sort = 'updated' THEN f.content_updated_at END DESC NULLS LAST,
    CASE
      WHEN p.sort NOT IN ('top', 'most_reviewed', 'recent', 'updated')
        THEN f.trend_score
    END DESC NULLS LAST,
    f.published_at DESC,
    f.id
  LIMIT (SELECT page_limit FROM params)
  OFFSET (SELECT page_offset FROM params);
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.community_search(text, text[], numeric, public.race_type[], text[], public.item_type[], boolean, text, jsonb, text[], text[], text[], text, boolean, uuid[], text, integer, integer) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.community_search(text, text[], numeric, public.race_type[], text[], public.item_type[], boolean, text, jsonb, text[], text[], text[], text, boolean, uuid[], text, integer, integer) TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.community_update_publication(p_id uuid, p_title text, p_description text, p_specialization text, p_refresh boolean, p_detected_specialization text DEFAULT NULL::text, p_stats jsonb DEFAULT NULL::jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_user_id TEXT := private.user_id();
  v_publication public.community_build%ROWTYPE;
  v_build_snapshot JSONB;
  v_snapshot JSONB;
  v_stats JSONB;
  v_facets RECORD;
  v_title TEXT;
  v_description TEXT;
  v_specialization TEXT;
  v_detected TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION USING MESSAGE = 'NOT_AUTHENTICATED';
  END IF;

  SELECT *
  INTO v_publication
  FROM public.community_build cb
  WHERE cb.id = p_id
  FOR UPDATE;

  IF NOT FOUND OR v_publication.author_id <> v_user_id THEN
    RAISE EXCEPTION USING MESSAGE = 'PUBLICATION_NOT_FOUND';
  END IF;

  -- Abonnement expire : publication gelee (visible, notable, depubliable).
  IF NOT private.has_active_subscription() THEN
    RAISE EXCEPTION USING MESSAGE = 'FROZEN';
  END IF;

  v_title := private.community_normalize_title(p_title);
  v_description := private.community_normalize_description(p_description);
  v_specialization := private.community_check_specialization(p_specialization);

  IF coalesce(p_refresh, false) THEN
    v_detected := private.community_check_specialization(p_detected_specialization);
    v_stats := private.community_validate_stats(p_stats);

    IF v_publication.source_build_id IS NULL THEN
      RAISE EXCEPTION USING MESSAGE = 'SOURCE_BUILD_MISSING';
    END IF;

    SELECT b.snapshot
    INTO v_build_snapshot
    FROM public.build b
    WHERE b.id = v_publication.source_build_id
      AND b.user_id = v_user_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION USING MESSAGE = 'SOURCE_BUILD_MISSING';
    END IF;

    v_snapshot := private.community_normalize_snapshot(v_build_snapshot);
    SELECT * INTO v_facets FROM private.community_derive_facets(v_snapshot);

    UPDATE public.community_build_content c
    SET snapshot = v_snapshot,
        stats = v_stats,
        stat_vec = private.community_stats_to_vec(v_stats),
        item_ids = v_facets.item_ids,
        kit_ids = v_facets.kit_ids,
        implant_names = v_facets.implant_names,
        drug_id = v_facets.drug_id
    WHERE c.publication_id = p_id;

    UPDATE public.community_build cb
    SET title = v_title,
        description = v_description,
        specialization = v_specialization,
        detected_specialization = v_detected,
        game_version = private.current_game_version(),
        race = v_facets.race,
        gender = v_facets.gender,
        weapon_types = v_facets.weapon_types,
        has_heal_weapon = v_facets.has_heal_weapon,
        key_stats = private.community_key_stats(v_specialization, v_stats),
        content_updated_at = now()
    WHERE cb.id = p_id;

    RETURN;
  END IF;

  SELECT c.stats
  INTO v_stats
  FROM public.community_build_content c
  WHERE c.publication_id = p_id;

  UPDATE public.community_build cb
  SET title = v_title,
      description = v_description,
      specialization = v_specialization,
      key_stats = private.community_key_stats(v_specialization, v_stats)
  WHERE cb.id = p_id;
END;
$$;
