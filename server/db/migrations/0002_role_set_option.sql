-- The server switches to anon / authenticated in each transaction (SET LOCAL
-- ROLE), which needs the SET option on the membership.
--
-- Since PostgreSQL 16, a role that creates another one without being
-- superuser (CREATEROLE, as on Neon) becomes its member WITH ADMIN only: no
-- SET, no INHERIT. The baseline checked plain membership, so on such a
-- database it skipped the grant and every query failed with "permission
-- denied to set role". Skipped where the server's role can already switch
-- (forge-pg: granted by the admin; superusers).
DO $$
BEGIN
  IF NOT pg_has_role(current_user, 'anon', 'SET') THEN
    GRANT anon TO CURRENT_USER WITH SET TRUE;
  END IF;
  IF NOT pg_has_role(current_user, 'authenticated', 'SET') THEN
    GRANT authenticated TO CURRENT_USER WITH SET TRUE;
  END IF;
END
$$;
