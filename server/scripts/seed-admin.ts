import { db } from "../src/db.js";
import { env } from "../src/env.js";

const email = env.ADMIN_EMAIL.toLowerCase();
await db.user.upsert({
  where: { email },
  update: { role: "ADMIN", isActive: true },
  create: { email, role: "ADMIN" },
});
console.log(`Admin ready: ${email}`);
await db.$disconnect();
