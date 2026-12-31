import { config } from "dotenv";
import { z } from "zod";

config({ path: "../.env", quiet: true });

export const env = z
  .object({
    DATABASE_URL: z.string().min(1),
    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),
    SESSION_SECRET: z.string().min(32),
    ADMIN_EMAIL: z.email(),
    API_URL: z.url().default("http://localhost:4000"),
    APP_URL: z.url().default("http://localhost:4000/api/auth/me"),
    SMTP_HOST: z.string().default("localhost"),
    SMTP_PORT: z.coerce.number().default(1025),
    MAIL_FROM: z.string().default("Hotel <no-reply@hotel.local>"),
    HOTEL_TZ: z.string().default("Africa/Addis_Ababa"),
    NODE_ENV: z.string().default("development"),
  })
  .parse(process.env);
