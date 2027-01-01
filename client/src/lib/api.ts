export type User = { id: string; email: string; role: "ADMIN" | "RECEPTIONIST" };

export type Guest = { id: string; fullName: string; phone: string; email: string | null };

export type Booking = {
  id: string;
  checkIn: string;
  checkOut: string;
  nightlyRate: string;
  createdAt: string;
  status: "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";
  room: { number: string; type: string };
  guest: Guest;
};

export type Room = {
  id: string;
  number: string;
  type: string;
  floor: number;
  pricePerNight: string;
  status: "AVAILABLE" | "OCCUPIED" | "CLEANING" | "MAINTENANCE";
  description: string | null;
  sizeSqft: number | null;
  capacityAdults: number;
  capacityChildren: number;
  bedType: string | null;
  meeting: string | null;
  technology: string | null;
  bathroom: string | null;
  accessibility: string | null;
  kitchen: string | null;
  perk: string | null;
  images: string[];
};

export type RoomDetails = Room & { bookings: Omit<Booking, "room">[] };

export type Summary = {
  totalRooms: number;
  available: number;
  occupied: number;
  cleaning: number;
  arrivals: Booking[];
  departures: Booking[];
  occupancy?: number;
  activeStaff?: number;
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", data?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: data ? { "content-type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const fields = body?.fields?.length ? `: ${body.fields.join(", ")}` : "";
    throw new ApiError(res.status, (body?.error ?? "Something went wrong") + fields);
  }
  return body as T;
}

// Today in the hotel's time zone, as YYYY-MM-DD
export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Addis_Ababa" }).format(new Date());
