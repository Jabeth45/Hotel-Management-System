export type User = {
  id: string;
  email: string;
  role: "ADMIN" | "RECEPTIONIST";
};

export type StaffMember = User & {
  isActive: boolean;
};

export type Guest = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
};

export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "CLEANING" | "MAINTENANCE";
export type BookingStatus = "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";

export type Room = {
  id: string;
  number: string;
  type: string;
  floor: number;
  pricePerNight: string;
  status: RoomStatus;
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

export type Booking = {
  id: string;
  roomId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  status: BookingStatus;
  createdAt?: string;
  room: { id?: string; number: string; type: string; pricePerNight?: string };
  guest: Guest;
};

export type RoomDetails = Room & {
  bookings: Omit<Booking, "room">[];
};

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

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Addis_Ababa" }).format(new Date());

export function formatDate(iso: string) {
  const datePart = iso.slice(0, 10);
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

export function formatCurrency(value: string | number) {
  const num = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(num);
}
