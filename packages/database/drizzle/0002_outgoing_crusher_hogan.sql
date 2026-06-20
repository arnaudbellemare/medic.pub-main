ALTER TABLE "diagnosis" ADD COLUMN "isCategory" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "codingSystemVersion";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "blockId";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "depth";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "isResidual";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "isLeaf";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "chapter";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "primaryLocation";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "classKind";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "browserLink";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "iCatLink";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "sourceUri";--> statement-breakpoint
ALTER TABLE "diagnosis" DROP COLUMN "releaseUri";