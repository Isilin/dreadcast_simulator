-- A member can withdraw a subscription request until an admin validates it
-- (DELETE /api/subscriptions/{id}). A validated subscription stays: its
-- payment was checked.
CREATE POLICY "Allow user cancel own pending subscriptions" ON "subscription" AS PERMISSIVE FOR DELETE TO "authenticated" USING (((( SELECT auth.uid() AS uid) = user_id) AND (status = 'pending'::text)));
