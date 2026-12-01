-- The lifetime plan was seeded without its accent ("Illimite"); a label
-- already renamed by hand is left alone.
UPDATE "subscription_plan" SET "label" = 'Illimité' WHERE "code" = 'lifetime' AND "label" = 'Illimite';
