-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "accessibility" TEXT,
ADD COLUMN     "bathroom" TEXT,
ADD COLUMN     "bedType" TEXT,
ADD COLUMN     "capacityAdults" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN     "capacityChildren" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "kitchen" TEXT,
ADD COLUMN     "meeting" TEXT,
ADD COLUMN     "perk" TEXT,
ADD COLUMN     "sizeSqft" INTEGER,
ADD COLUMN     "technology" TEXT;
