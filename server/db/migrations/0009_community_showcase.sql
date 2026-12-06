-- Communauté shop window for guests: a few figures and the best rated
-- publications, so a visitor sees what an account opens before signing in.
-- Only what a signed-in player sees in the list, minus the author: no name,
-- no id, no content.

CREATE FUNCTION public.community_showcase_figures() RETURNS TABLE(build_count integer, author_count integer, week_count integer)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT
    count(*)::integer,
    count(DISTINCT cb.author_id)::integer,
    (count(*) FILTER (WHERE cb.published_at > now() - interval '7 days'))::integer
  FROM public.community_build cb;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.community_showcase_figures() FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.community_showcase_figures() TO anon, authenticated;
--> statement-breakpoint
-- Current game version first, then rated before unrated, best average, most
-- ratings, newest.
CREATE FUNCTION public.community_showcase(p_limit integer) RETURNS TABLE(id uuid, title text, specialization text, detected_specialization text, game_version text, race public.race_type, gender text, weapon_types public.item_type[], has_heal_weapon boolean, key_stats jsonb, rating_count integer, rating_avg numeric, published_at timestamp with time zone, content_updated_at timestamp with time zone)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT
    cb.id,
    cb.title,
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
    cb.content_updated_at
  FROM public.community_build cb
  LEFT JOIN public.game_version gv ON gv.code = cb.game_version
  ORDER BY
    coalesce(gv.is_current, false) DESC,
    (cb.rating_count > 0) DESC,
    cb.rating_avg DESC NULLS LAST,
    cb.rating_count DESC,
    cb.published_at DESC
  LIMIT least(greatest(coalesce(p_limit, 3), 0), 6);
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.community_showcase(integer) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.community_showcase(integer) TO anon, authenticated;
