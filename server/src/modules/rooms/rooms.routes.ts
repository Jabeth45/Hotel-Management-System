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
});

export const roomsRouter = Router();

roomsRouter.get("/", async (_req, res) => {
  res.json(await db.room.findMany({ orderBy: { number: "asc" } }));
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
