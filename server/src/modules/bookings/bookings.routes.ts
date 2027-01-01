import { Router } from "express";
import { z } from "zod";
import { db } from "../../db.js";
import { audit } from "../../lib/audit.js";
import { HttpError } from "../../lib/http-error.js";
import { today } from "../../lib/today.js";

const booking = z
  .object({
    roomId: z.string().min(1),
    guestId: z.string().min(1),
    checkIn: z.iso.date().transform((d) => new Date(d)),
    checkOut: z.iso.date().transform((d) => new Date(d)),
  })
  .refine((b) => b.checkOut > b.checkIn, { path: ["checkOut"] });

const details = { room: true, guest: true } as const;

async function find(id: string) {
  const found = await db.booking.findUnique({ where: { id } });
  if (!found) throw new HttpError(404, "Not found");
  return found;
}

export const bookingsRouter = Router();

bookingsRouter.get("/", async (_req, res) => {
  res.json(await db.booking.findMany({ include: details, orderBy: { checkIn: "desc" }, take: 100 }));
});

bookingsRouter.post("/", async (req, res) => {
  const data = booking.parse(req.body);
  if (data.checkIn < today()) throw new HttpError(400, "Check-in cannot be in the past");

  const room = await db.room.findUnique({ where: { id: data.roomId } });
  if (!room) throw new HttpError(404, "Room not found");
  if (room.status === "MAINTENANCE") throw new HttpError(409, "Room is under maintenance");

  // Double bookings are blocked by the database itself
  // The price comes from the room, never from the browser
  const created = await db.booking.create({ data: { ...data, nightlyRate: room.pricePerNight }, include: details });
  await audit("booking_created", res.locals.user.id, created.id);
  res.status(201).json(created);
});

bookingsRouter.post("/:id/cancel", async (req, res) => {
  const current = await find(String(req.params.id));
  if (current.status !== "CONFIRMED") throw new HttpError(409, "Only confirmed bookings can be cancelled");

  const updated = await db.booking.update({
    where: { id: current.id, status: "CONFIRMED" },
    data: { status: "CANCELLED" },
  });
  await audit("booking_cancelled", res.locals.user.id, updated.id);
  res.json(updated);
});

bookingsRouter.post("/:id/check-in", async (req, res) => {
  const current = await find(String(req.params.id));
  if (current.status !== "CONFIRMED") throw new HttpError(409, "Booking is not waiting for check-in");
  const now = today();
  if (now < current.checkIn || now >= current.checkOut) {
    throw new HttpError(409, "Today is outside the booking dates");
  }

  // Both changes happen together or not at all
  const updated = await db.$transaction(async (tx) => {
    const room = await tx.room.findUnique({ where: { id: current.roomId } });
    if (room?.status !== "AVAILABLE") throw new HttpError(409, "Room is not ready");
    await tx.room.update({ where: { id: room.id, status: "AVAILABLE" }, data: { status: "OCCUPIED" } });
    return tx.booking.update({
      where: { id: current.id, status: "CONFIRMED" },
      data: { status: "CHECKED_IN" },
    });
  });
  await audit("check_in", res.locals.user.id, updated.id);
  res.json(updated);
});

bookingsRouter.post("/:id/check-out", async (req, res) => {
  const current = await find(String(req.params.id));
  if (current.status !== "CHECKED_IN") throw new HttpError(409, "Guest is not checked in");

  // Leaving early frees the remaining nights (a stay is at least one night)
  const nextDay = new Date(current.checkIn.getTime() + 24 * 60 * 60 * 1000);
  const left = today() > nextDay ? today() : nextDay;
  const checkOut = left < current.checkOut ? left : current.checkOut;

  const updated = await db.$transaction(async (tx) => {
    await tx.room.update({ where: { id: current.roomId }, data: { status: "CLEANING" } });
    return tx.booking.update({
      where: { id: current.id, status: "CHECKED_IN" },
      data: { status: "CHECKED_OUT", checkOut },
    });
  });
  await audit("check_out", res.locals.user.id, updated.id);
  res.json(updated);
});
