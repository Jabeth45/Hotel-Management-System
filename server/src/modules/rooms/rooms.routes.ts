import { Router } from "express";
import { z } from "zod";
import { db } from "../../db.js";
import { audit } from "../../lib/audit.js";
import { requireAdmin } from "../../middleware/auth.js";

// Only these fields can ever be written
const room = z.object({
  number: z.string().trim().min(1).max(10),
  type: z.string().trim().min(1).max(40),
  floor: z.number().int().min(0).max(100),
  pricePerNight: z.number().positive().max(1_000_000),
  status: z.enum(["AVAILABLE", "OCCUPIED", "CLEANING", "MAINTENANCE"]).optional(),
  description: z.string().trim().max(1000).optional(),
  sizeSqft: z.number().int().positive().max(100_000).optional(),
  capacityAdults: z.number().int().min(1).max(20).optional(),
  capacityChildren: z.number().int().min(0).max(20).optional(),
  bedType: z.string().trim().max(80).optional(),
  meeting: z.string().trim().max(80).optional(),
  technology: z.string().trim().max(80).optional(),
  bathroom: z.string().trim().max(80).optional(),
  accessibility: z.string().trim().max(80).optional(),
  kitchen: z.string().trim().max(80).optional(),
  perk: z.string().trim().max(120).optional(),
  // Only https links or files from client/public/rooms
  images: z.array(z.string().max(500).regex(/^(https:\/\/|\/rooms\/)/)).max(8).optional(),
});

export const roomsRouter = Router();

roomsRouter.get("/", async (_req, res) => {
  res.json(await db.room.findMany({ orderBy: { number: "asc" } }));
});

roomsRouter.get("/:id", async (req, res) => {
  const found = await db.room.findUnique({
    where: { id: String(req.params.id) },
    include: {
      bookings: {
        where: { status: { not: "CANCELLED" } },
        include: { guest: true },
        orderBy: { checkIn: "desc" },
        take: 100,
      },
    },
  });
  if (!found) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(found);
});

roomsRouter.post("/", requireAdmin, async (req, res) => {
  const created = await db.room.create({ data: room.parse(req.body) });
  await audit("room_created", res.locals.user.id, created.number);
  res.status(201).json(created);
});

roomsRouter.patch("/:id", requireAdmin, async (req, res) => {
  const updated = await db.room.update({
    where: { id: String(req.params.id) },
    data: room.partial().parse(req.body),
  });
  await audit("room_updated", res.locals.user.id, updated.number);
  res.json(updated);
});

roomsRouter.delete("/:id", requireAdmin, async (req, res) => {
  const removed = await db.room.delete({ where: { id: String(req.params.id) } });
  await audit("room_deleted", res.locals.user.id, removed.number);
  res.status(204).end();
});

// Any staff member can mark a cleaned room as ready
roomsRouter.post("/:id/ready", async (req, res) => {
  const updated = await db.room.update({
    where: { id: String(req.params.id), status: "CLEANING" },
    data: { status: "AVAILABLE" },
  });
  await audit("room_ready", res.locals.user.id, updated.number);
  res.json(updated);
});
