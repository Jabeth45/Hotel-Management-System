import { BedDouble, CalendarCheck, DoorOpen, LogIn, LogOut, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, type Room, type Summary, today, type User } from "../../lib/api";
import { BookingDialog } from "../rooms/Dialogs";

type Row = Summary["arrivals"][number] & { room: Room };
type Data = { summary: Summary; rooms: Room[]; bookings: Row[] };

const day = (value: string) =>
  new Date(value).toLocaleDateString("en", { day: "2-digit", month: "short", timeZone: "UTC" });

// Nights stayed times the room price
const total = (b: Row) =>
  `$${(((Date.parse(b.checkOut) - Date.parse(b.checkIn)) / 864e5) * Number(b.room.pricePerNight)).toLocaleString("en")}`;

const statusLook = {
  CONFIRMED: ["Booked", "text-warn"],
  CHECKED_IN: ["Staying", "text-ok"],
  CHECKED_OUT: ["Left", "text-muted"],
  CANCELLED: ["Cancelled", "text-bad"],
} as const;

const order = { CHECKED_IN: 0, CONFIRMED: 1, CHECKED_OUT: 2, CANCELLED: 3 };

function Stat({ label, value, Icon, tone }: { label: string; value: number; Icon: LucideIcon; tone: string }) {
  return (
    <div className="rounded-lg bg-soft p-3">
      <p className="flex items-center gap-2 text-xs text-muted">
        <span className={`tag !p-1.5 ${tone}`}>
          <Icon size={14} aria-hidden />
        </span>
        {label}
      </p>
      <p className="mt-2 text-right text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function QuickAction({ data, onDone }: { data: Data; onDone: (path: string) => void }) {
  const [tab, setTab] = useState<"in" | "out">("in");
  const [chosen, setChosen] = useState("");
  const list =
    tab === "in"
      ? data.bookings.filter((b) => b.status === "CONFIRMED" && data.summary.arrivals.some((a) => a.id === b.id))
      : data.bookings.filter((b) => b.status === "CHECKED_IN");
  const booking = list.find((b) => b.id === chosen) ?? list[0];
  const name = tab === "in" ? "Check in" : "Check out";

  const proceed = () => {
    if (!booking || !confirm(`${name} ${booking.guest.fullName}, room ${booking.room.number}?`)) return;
    onDone(`/bookings/${booking.id}/${tab === "in" ? "check-in" : "check-out"}`);
  };

  return (
    <section className="card p-4">
      <h2 className="mb-3 font-semibold">Quick action</h2>
      <div className="mb-3 flex gap-2">
        {(["in", "out"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={tab === t ? "btn !py-1.5" : "btn-line"}>
            {t === "in" ? "Check in" : "Check out"}
          </button>
        ))}
      </div>
      {!booking ? (
        <p className="text-sm text-muted">{tab === "in" ? "No arrivals waiting today." : "No guests are staying."}</p>
      ) : (
        <>
          <label className="block text-sm text-muted">
            Room and guest
            <select value={booking.id} onChange={(e) => setChosen(e.target.value)} className="input mt-1 text-text">
              {list.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.room.number}, {b.guest.fullName}
                </option>
              ))}
            </select>
          </label>
          <dl className="my-3 space-y-1.5 text-sm">
            {[
              ["Room type", booking.room.type],
              ["Stay", `${day(booking.checkIn)} to ${day(booking.checkOut)}`],
              ["Phone", booking.guest.phone],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between gap-3">
                <dt className="text-muted">{term}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between border-t border-line pt-2">
              <dt className="font-medium">Total charge</dt>
              <dd className="text-xl font-semibold tabular-nums">{total(booking)}</dd>
            </div>
          </dl>
          <button onClick={proceed} className="btn w-full">
            {name}
          </button>
        </>
      )}
    </section>
  );
}

export default function Home({ user, onOpenRoom }: { user: User; onOpenRoom: (number: string) => void }) {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(false);

  const load = useCallback(async () => {
    try {
      const [summary, rooms, bookings] = await Promise.all([
        api<Summary>("/dashboard"),
        api<Room[]>("/rooms"),
        api<Row[]>("/bookings"),
      ]);
      setData({ summary, rooms, bookings });
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (path: string) => {
    setError("");
    try {
      await api(path, "POST");
    } catch (e) {
      setError((e as Error).message);
    }
    await load();
  };

  if (!data) return <p className="text-muted">{error || "Loading..."}</p>;

  const { summary, rooms, bookings } = data;
  const now = today();
  const reserved = new Set(
    bookings.filter((b) => b.status === "CONFIRMED" && b.checkOut.slice(0, 10) > now).map((b) => b.room.number),
  ).size;
  const guests = bookings
    .filter((b) => b.status !== "CANCELLED")
    .sort((a, b) => order[a.status] - order[b.status] || a.checkIn.localeCompare(b.checkIn))
    .slice(0, 8);
  const attention = rooms.filter((r) => r.status === "CLEANING" || r.status === "MAINTENANCE");

  return (
    <>
      <h1 className="sr-only">Home</h1>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <section className="card p-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold">Overview</h2>
              {user.role === "ADMIN" && (
                <p className="text-xs text-muted">
                  {summary.occupancy}% occupied, {summary.activeStaff} active staff
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Check-ins today" value={summary.arrivals.length} Icon={LogIn} tone="text-ok" />
              <Stat label="Check-outs due" value={summary.departures.length} Icon={LogOut} tone="text-bad" />
              <Stat label="Rooms free" value={summary.available} Icon={DoorOpen} tone="text-link" />
              <Stat label="Rooms reserved" value={reserved} Icon={CalendarCheck} tone="text-warn" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {rooms.slice(0, 4).map((r) => (
                <button
                  key={r.id}
                  onClick={() => onOpenRoom(r.number)}
                  className="relative h-28 cursor-pointer overflow-hidden rounded-lg bg-soft"
                >
                  {r.images[0] ? (
                    <img src={r.images[0]} alt="" className="size-full object-cover" />
                  ) : (
                    <BedDouble size={32} className="mx-auto text-muted" aria-hidden />
                  )}
                  <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1 text-left text-xs text-white">
                    {r.number}, {r.type}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">Guest list</h2>
              <button onClick={() => setBooking(true)} disabled={rooms.length === 0} className="btn !py-1.5">
                New booking
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead>
                  <tr className="border-b border-line">
                    {["Guest name", "Check in", "Check out", "Room type", "Room", "Status"].map((h) => (
                      <th key={h} className="py-2 pr-4 font-medium">
                        {h}
                      </th>
                    ))}
                    <th className="py-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {guests.map((b) => (
                    <tr key={b.id} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-4">{b.guest.fullName}</td>
                      <td className="pr-4 text-muted">{day(b.checkIn)}</td>
                      <td className="pr-4 text-muted">{day(b.checkOut)}</td>
                      <td className="pr-4 text-muted">{b.room.type}</td>
                      <td className="pr-4">{b.room.number}</td>
                      <td className="pr-4">
                        <span className={`tag ${statusLook[b.status][1]}`}>{statusLook[b.status][0]}</span>
                      </td>
                      <td className="text-right tabular-nums">{total(b)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {guests.length === 0 && <p className="py-3 text-sm text-muted">No bookings yet.</p>}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="card p-4">
            <h2 className="mb-2 font-semibold">Room cleaning</h2>
            {attention.length === 0 && <p className="text-sm text-muted">Every room is clean.</p>}
            <ul className="divide-y divide-line">
              {attention.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="font-medium">{r.number}</span>
                  <span className={`tag ${r.status === "CLEANING" ? "text-bad" : "text-warn"}`}>
                    {r.status === "CLEANING" ? "Dirty" : "Repair"}
                  </span>
                  {r.status === "CLEANING" && (
                    <button onClick={() => act(`/rooms/${r.id}/ready`)} className="btn-line ml-auto">
                      Mark ready
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <QuickAction data={data} onDone={act} />
        </div>
      </div>

      {booking && (
        <BookingDialog
          rooms={rooms.filter((r) => r.status !== "MAINTENANCE")}
          onClose={() => setBooking(false)}
          onSaved={() => {
            setBooking(false);
            load();
          }}
        />
      )}
    </>
  );
}
