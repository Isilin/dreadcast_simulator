-- December patch.
-- Protection score, an internal stat: Peau d'acier gives it (seed 028). The
-- app does not show it nor use it yet, so it stays out of the Communauté
-- stat vectors; it goes last in the enum.
-- Kits can now add integrity (Résistant: +25) and reach (Long: +1) to their
-- item.
ALTER TYPE "public"."stat_property" ADD VALUE 'protection';--> statement-breakpoint
ALTER TABLE "kit" ADD COLUMN "integrity_bonus" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "kit" ADD COLUMN "reach_bonus" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "kit" ADD CONSTRAINT "valid_kit_integrity_bonus" CHECK ((integrity_bonus >= '-100'::integer) AND (integrity_bonus <= 100));--> statement-breakpoint
ALTER TABLE "kit" ADD CONSTRAINT "valid_kit_reach_bonus" CHECK ((reach_bonus >= '-5'::integer) AND (reach_bonus <= 5));
