import type { RequestHandler } from "express";
import { db } from "../db.js";

// Loads the user on every request, so disabling an account works at once
export const requireAuth: RequestHandler = async (req, res, next) => {
  const id = req.session.userId;
  const user = id ? await db.user.findUnique({ where: { id } }) : null;
  if (!user || !user.isActive) {
    res.status(401).json({ error: "Please sign in" });
    return;
  }
  res.locals.user = user;
  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Admins only" });
    return;
  }
  next();
};
