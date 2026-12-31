import { Router } from "express";
import { z } from "zod";
import { db } from "../../db.js";
import { audit } from "../../lib/audit.js";
import { sendInvite } from "../../lib/mailer.js";

const invite = z.object({
  email: z.email().transform((e) => e.toLowerCase()),
  role: z.enum(["ADMIN", "RECEPTIONIST"]).default("RECEPTIONIST"),
});
const fields = { id: true, email: true, role: true, isActive: true } as const;

export const staffRouter = Router();

staffRouter.get("/", async (_req, res) => {
  res.json(await db.user.findMany({ select: fields, orderBy: { email: "asc" } }));
});

staffRouter.post("/", async (req, res) => {
  const created = await db.user.create({ data: invite.parse(req.body), select: fields });
  await audit("staff_invited", res.locals.user.id, created.email);

  let emailSent = true;
  try {
    await sendInvite(created.email);
  } catch (error) {
    console.error("Invite email failed:", (error as Error).message);
    emailSent = false;
  }
  res.status(201).json({ ...created, emailSent });
});

staffRouter.patch("/:id", async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  const id = String(req.params.id);
  if (id === res.locals.user.id) {
    res.status(400).json({ error: "You cannot change your own account" });
    return;
  }
  const updated = await db.user.update({ where: { id }, data: { isActive }, select: fields });
  await audit(isActive ? "staff_enabled" : "staff_disabled", res.locals.user.id, updated.email);
  res.json(updated);
});
