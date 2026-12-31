import { Router } from "express";
import { z } from "zod";
import { db } from "../../db.js";
import { audit } from "../../lib/audit.js";

const guest = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ]{7,20}$/),
  email: z.email().optional(),
});

export const guestsRouter = Router();

guestsRouter.get("/", async (req, res) => {
  const q = z.string().trim().max(100).default("").parse(req.query.q);
  res.json(
    await db.guest.findMany({
      where: q
        ? { OR: [{ fullName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] }
        : undefined,
      orderBy: { fullName: "asc" },
      take: 50,
    }),
  );
});

guestsRouter.post("/", async (req, res) => {
  const created = await db.guest.create({ data: guest.parse(req.body) });
  await audit("guest_created", res.locals.user.id, created.id);
  res.status(201).json(created);
});

guestsRouter.patch("/:id", async (req, res) => {
  const updated = await db.guest.update({
    where: { id: String(req.params.id) },
    data: guest.partial().parse(req.body),
  });
  await audit("guest_updated", res.locals.user.id, updated.id);
  res.json(updated);
});
