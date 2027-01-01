export type User = { id: string; email: string; role: "ADMIN" | "RECEPTIONIST" };

export type Booking = {
  id: string;
  checkIn: string;
  checkOut: string;
  room: { number: string; type: string };
  guest: { fullName: string; phone: string };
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

export async function api<T>(path: string, method = "GET"): Promise<T> {
  const res = await fetch(`/api${path}`, { method });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.error ?? "Something went wrong");
  return body as T;
}
