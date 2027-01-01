-- Each booking keeps the price it was made at
ALTER TABLE "Booking" ADD COLUMN "nightlyRate" DECIMAL(10,2);

UPDATE "Booking" SET "nightlyRate" = "Room"."pricePerNight" FROM "Room" WHERE "Room"."id" = "Booking"."roomId";

ALTER TABLE "Booking" ALTER COLUMN "nightlyRate" SET NOT NULL;
