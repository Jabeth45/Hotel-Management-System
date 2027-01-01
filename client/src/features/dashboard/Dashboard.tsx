import { useCallback, useEffect, useState } from "react";
import { api, type Booking, type Summary, type User } from "../../lib/api";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </div>
  );
}

type ListProps = { title: string; empty: string; action: string; items: Booking[]; onAction: (id: string) => void };

function BookingList({ title, empty, action, items, onAction }: ListProps) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {items.length === 0 && <p className="text-sm text-muted">{empty}</p>}
      <ul className="divide-y divide-line">
        {items.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{b.guest.fullName}</p>
              <p className="text-sm text-muted">
                Room {b.room.number} · {b.checkIn.slice(0, 10)} to {b.checkOut.slice(0, 10)}
              </p>
            </div>
            <button
              onClick={() => onAction(b.id)}
              className="shrink-0 cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
            >
              {action}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Dashboard({ user }: { user: User }) {
  const [data, setData] = useState<Summary>();
  const [error, setError] = useState("");

  const load = useCallback(
    () => api<Summary>("/dashboard").then(setData).catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const act = (id: string, step: "check-in" | "check-out") => {
    setError("");
    api(`/bookings/${id}/${step}`, "POST")
      .catch((e) => setError(e.message))
      .finally(load);
  };

  if (!data) return <p className="text-muted">{error || "Loading..."}</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{user.role === "ADMIN" ? "Admin dashboard" : "Front desk"}</h1>
      {error && (
        <p role="alert" className="rounded-xl border border-accent/50 bg-accent/10 p-3 text-sm">
          {error}
        </p>
      )}
      <div className={`grid grid-cols-2 gap-4 ${user.role === "ADMIN" ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
        <Stat label="Total rooms" value={data.totalRooms} />
        <Stat label="Available" value={data.available} />
        <Stat label="Occupied" value={data.occupied} />
        <Stat label="Cleaning" value={data.cleaning} />
        {user.role === "ADMIN" && (
          <>
            <Stat label="Occupancy" value={`${data.occupancy}%`} />
            <Stat label="Active staff" value={data.activeStaff ?? 0} />
          </>
        )}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <BookingList
          title="Arrivals today"
          empty="No arrivals today."
          action="Check in"
          items={data.arrivals}
          onAction={(id) => act(id, "check-in")}
        />
        <BookingList
          title="Departures due"
          empty="No departures due."
          action="Check out"
          items={data.departures}
          onAction={(id) => act(id, "check-out")}
        />
      </div>
    </div>
  );
}
