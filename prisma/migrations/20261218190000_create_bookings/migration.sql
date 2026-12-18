CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "BookingStatus" AS ENUM ('confirmed', 'cancelled');

CREATE TABLE "bookings" (
  "id"            UUID            NOT NULL,
  "room"          TEXT            NOT NULL,
  "customer_name" TEXT            NOT NULL,
  "starts_at"     TIMESTAMPTZ(3)  NOT NULL,
  "ends_at"       TIMESTAMPTZ(3)  NOT NULL,
  "status"        "BookingStatus" NOT NULL DEFAULT 'confirmed',
  "created_at"    TIMESTAMPTZ(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "bookings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "bookings_time_order" CHECK ("ends_at" > "starts_at"),
  -- Two confirmed bookings of one room can never overlap, even when requests arrive together.
  CONSTRAINT "bookings_no_overlap" EXCLUDE USING gist (
    "room" WITH =,
    tstzrange("starts_at", "ends_at") WITH &&
  ) WHERE ("status" = 'confirmed')
);

CREATE INDEX "bookings_starts_at_idx" ON "bookings" ("starts_at");
