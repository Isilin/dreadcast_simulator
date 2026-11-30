-- Prices are public (GET /api/subscription-plans answers without a
-- session): a visitor reads the active plans before signing in.
CREATE POLICY "Allow read active subscription_plan to anon" ON "subscription_plan" AS PERMISSIVE FOR SELECT TO "anon" USING (is_active);
