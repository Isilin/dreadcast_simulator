-- Community reviews lose their short text: a review is now only a rating
-- (1 to 5 stars). The texts already written are dropped with the column;
-- its column-level UPDATE grant goes with it, UPDATE (stars) stays.

ALTER TABLE "community_review" DROP CONSTRAINT "valid_community_review_body";--> statement-breakpoint
ALTER TABLE "community_review" DROP COLUMN "body";
