import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

config({ path: "../.env", quiet: true });

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const room = await db.room.create({
  data: { number: `TEST-${Date.now()}`, type: "Deluxe", floor: 3, pricePerNight: 100 },
});
const guest = await db.guest.create({ data: { fullName: "Test Guest", phone: "000" } });

const book = (from: string, to: string) =>
  db.booking.create({
    data: { roomId: room.id, guestId: guest.id, checkIn: new Date(from), checkOut: new Date(to), nightlyRate: 100 },
  });

async function expect(name: string, allowed: boolean, from: string, to: string) {
  let ok = true;
  let error = "";
  try {
    await book(from, to);
  } catch (e) {
    ok = false;
    error = String(e);
  }
  const wanted = allowed ? ok : /booking_(no_overlap|dates_valid)|23P01|23514/.test(error);
  console.log(`${wanted ? "PASS" : "FAIL"}  ${name}`);
  if (!wanted) {
    console.log(error);
    process.exitCode = 1;
  }
}

try {
  await expect("first booking is accepted", true, "2027-01-10", "2027-01-15");
  await expect("overlapping booking is rejected", false, "2027-01-12", "2027-01-18");
  await expect("same-day turnover is accepted", true, "2027-01-15", "2027-01-17");
  await expect("check-out before check-in is rejected", false, "2027-02-05", "2027-02-01");
} finally {
  await db.booking.deleteMany({ where: { roomId: room.id } });
  await db.room.delete({ where: { id: room.id } });
  await db.guest.delete({ where: { id: guest.id } });
  await db.$disconnect();
}
