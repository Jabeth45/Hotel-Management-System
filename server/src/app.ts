import connectPgSimple from "connect-pg-simple";
import express, { type ErrorRequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import session from "express-session";
import helmet from "helmet";
import { ZodError } from "zod";
import { env } from "./env.js";
import { HttpError } from "./lib/http-error.js";
import { requireAdmin, requireAuth } from "./middleware/auth.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { bookingsRouter } from "./modules/bookings/bookings.routes.js";
import { guestsRouter } from "./modules/guests/guests.routes.js";
import { roomsRouter } from "./modules/rooms/rooms.routes.js";
import { staffRouter } from "./modules/staff/staff.routes.js";

const app = express();
const PgStore = connectPgSimple(session);
const origins = [new URL(env.APP_URL).origin, new URL(env.API_URL).origin];
const isProd = env.NODE_ENV === "production";
if (isProd) app.set("trust proxy", 1);

app.use(helmet());
app.use(express.json({ limit: "20kb" }));

// Changes must come from our own pages (CSRF protection)
app.use((req, res, next) => {
  const safe = ["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (!safe && !origins.includes(req.get("origin") ?? "")) {
    res.status(403).json({ error: "Bad origin" });
    return;
  }
  next();
});

app.use(
  session({
    name: "hms.sid",
    secret: env.SESSION_SECRET,
    store: new PgStore({ conString: env.DATABASE_URL }),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: isProd, maxAge: 8 * 60 * 60 * 1000 },
  }),
);

app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }), authRouter);
app.use("/api/rooms", requireAuth, roomsRouter);
app.use("/api/guests", requireAuth, guestsRouter);
app.use("/api/staff", requireAuth, requireAdmin, staffRouter);
app.use("/api/bookings", requireAuth, bookingsRouter);
app.use("/api/dashboard", requireAuth, dashboardRouter);

// Known database and input errors get a clear answer; the rest stay private
const known: Record<string, [number, string]> = {
  P2002: [409, "That already exists"],
  P2003: [409, "It is still used by other records"],
  P2025: [404, "Not found"],
};

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (/booking_no_overlap|23P01/.test(String(error))) {
    res.status(409).json({ error: "Room is already booked for those dates" });
    return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({ error: "Invalid input", fields: error.issues.map((i) => i.path.join(".")) });
    return;
  }
  const match = known[error?.code];
  if (match) {
    res.status(match[0]).json({ error: match[1] });
    return;
  }
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Something went wrong" });
};
app.use(onError);

app.listen(4000, "localhost", () => console.log("API on http://localhost:4000"));
