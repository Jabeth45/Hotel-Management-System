import connectPgSimple from "connect-pg-simple";
import express, { type ErrorRequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import session from "express-session";
import helmet from "helmet";
import { env } from "./env.js";
import { authRouter } from "./modules/auth/auth.routes.js";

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

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Something went wrong" });
};
app.use(onError);

app.listen(4000, "localhost", () => console.log("API on http://localhost:4000"));
