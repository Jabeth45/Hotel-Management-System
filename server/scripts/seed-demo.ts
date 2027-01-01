import { db } from "../src/db.js";
import { today } from "../src/lib/today.js";

// Demo data for local testing only
const day = (n: number) => new Date(today().getTime() + n * 86_400_000);
const images = ["/rooms/bedroom.svg", "/rooms/bed.svg", "/rooms/bath.svg"];

const rooms = [
  { number: "244", type: "Deluxe King Room", floor: 3, pricePerNight: 4500, sizeSqft: 400, bedType: "King bed, sofa and table" },
  { number: "245", type: "Ocean View Suite", floor: 3, pricePerNight: 6000, sizeSqft: 520, bedType: "King bed and lounge sofa" },
  { number: "301", type: "Twin Room", floor: 4, pricePerNight: 3000, sizeSqft: 300, bedType: "Two single beds" },
];

for (const room of rooms) {
  const data = {
    ...room,
    images,
    capacityAdults: 2,
    capacityChildren: 1,
    description:
      "A calm, spacious room with premium linens, a seating area and floor-to-ceiling windows. Includes fast Wi-Fi, a 55-inch smart TV and a work desk.",
    meeting: "1 bedroom and meeting corner",
    technology: "TV, fridge, AC, coffee maker",
    bathroom: "1 attached bathroom",
    accessibility: "1 balcony, free Wi-Fi",
    kitchen: "1 mini kitchen",
    perk: "Complimentary breakfast with this room",
  };
  await db.room.upsert({ where: { number: room.number }, update: data, create: data });
}

const stays = [
  { room: "244", name: "Dipon Nath", phone: "+251911000101", from: 2, to: 5 },
  { room: "244", name: "Pronit Das", phone: "+251911000102", from: 9, to: 13 },
  { room: "244", name: "Nayan Paul", phone: "+251911000103", from: 18, to: 21 },
  { room: "245", name: "Sara Bekele", phone: "+251911000104", from: 0, to: 2 },
];

for (const stay of stays) {
  const room = await db.room.findUniqueOrThrow({ where: { number: stay.room } });
  const guest =
    (await db.guest.findFirst({ where: { phone: stay.phone } })) ??
    (await db.guest.create({ data: { fullName: stay.name, phone: stay.phone } }));
  if (await db.booking.findFirst({ where: { roomId: room.id, guestId: guest.id } })) continue;
  try {
    await db.booking.create({
      data: { roomId: room.id, guestId: guest.id, checkIn: day(stay.from), checkOut: day(stay.to), nightlyRate: room.pricePerNight },
    });
  } catch {
    console.log(`Skipped ${stay.name}: room ${stay.room} is already booked then`);
  }
}
console.log("Demo data ready");
await db.$disconnect();
