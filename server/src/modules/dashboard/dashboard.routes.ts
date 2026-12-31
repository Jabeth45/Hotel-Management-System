import { Router } from "express";
import { db } from "../../db.js";
import { today } from "../../lib/today.js";

const details = { room: true, guest: true } as const;

export const dashboardRouter = Router();

dashboardRouter.get("/", async (_req, res) => {
  const now = today();
  const [rooms, arrivals, departures] = await Promise.all([
    db.room.findMany({ select: { status: true } }),
    db.booking.findMany({ where: { status: "CONFIRMED", checkIn: now }, include: details }),
    db.booking.findMany({ where: { status: "CHECKED_IN", checkOut: { lte: now } }, include: details }),
  ]);
  const count = (status: string) => rooms.filter((r) => r.status === status).length;
  const summary = {
    totalRooms: rooms.length,
    available: count("AVAILABLE"),
    occupied: count("OCCUPIED"),
    cleaning: count("CLEANING"),
    arrivals,
    departures,
  };

  if (res.locals.user.role !== "ADMIN") {
    res.json(summary);
    return;
  }
  res.json({
    ...summary,
    occupancy: rooms.length ? Math.round((summary.occupied / rooms.length) * 100) : 0,
    activeStaff: await db.user.count({ where: { isActive: true } }),
  });
});
