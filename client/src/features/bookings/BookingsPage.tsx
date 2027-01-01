import { Plus, Search } from "lucide-react";
import { useState } from "react";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import DataTable, { type Column } from "../../components/ui/DataTable";
import { EmptyState, ErrorState, Loading } from "../../components/ui/States";
import StatusBadge from "../../components/ui/StatusBadge";
import { today } from "../../lib/api";
import { money, nights, shortDate } from "../../lib/format";
import { type BookingRow, useAction, useBookings } from "../../lib/queries";
import BookingDetailsDialog from "./BookingDetailsDialog";
import BookingFormDialog from "./BookingFormDialog";

const filters = [
  ["", "All statuses"],
  ["CONFIRMED", "Booked"],
  ["CHECKED_IN", "Staying"],
  ["CHECKED_OUT", "Left"],
  ["CANCELLED", "Cancelled"],
];

type Verb = "Check in" | "Check out" | "Cancel booking";
const paths: Record<Verb, string> = { "Check in": "check-in", "Check out": "check-out", "Cancel booking": "cancel" };

export default function BookingsPage() {
  const bookings = useBookings();
  const action = useAction();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [creating, setCreating] = useState(false);
  const [details, setDetails] = useState<BookingRow>();
  const [pending, setPending] = useState<{ verb: Verb; booking: BookingRow }>();

  if (!bookings.data) {
    return bookings.error ? <ErrorState message={bookings.error.message} onRetry={() => bookings.refetch()} /> : <Loading />;
  }

  const needle = query.trim().toLowerCase();
  const rows = bookings.data.filter(
    (b) =>
      (!status || b.status === status) &&
      [b.guest.fullName, b.guest.phone, b.room.number].some((v) => v.toLowerCase().includes(needle)),
  );
  const now = today();

  const button = (verb: Verb, b: BookingRow, label: string = verb) => (
    <button onClick={() => setPending({ verb, booking: b })} disabled={action.isPending} className="btn-line">
      {label}
    </button>
  );

  const columns: Column<BookingRow>[] = [
    {
      header: "Guest",
      cell: (b) => (
        <>
          <span className="block font-medium">{b.guest.fullName}</span>
          <span className="block text-muted">{b.guest.phone}</span>
        </>
      ),
    },
    { header: "Room", cell: (b) => b.room.number },
    { header: "Stay", cell: (b) => `${shortDate(b.checkIn)} to ${shortDate(b.checkOut)}` },
    { header: "Total", cell: (b) => money(nights(b.checkIn, b.checkOut) * Number(b.nightlyRate)) },
    { header: "Status", cell: (b) => <StatusBadge status={b.status} /> },
    {
      header: "Actions",
      cell: (b) => (
        <div className="flex flex-wrap justify-end gap-2 md:justify-start">
          <button onClick={() => setDetails(b)} className="btn-line">
            Details
          </button>
          {b.status === "CONFIRMED" && b.checkIn.slice(0, 10) <= now && now < b.checkOut.slice(0, 10) && button("Check in", b)}
          {b.status === "CHECKED_IN" && button("Check out", b)}
          {b.status === "CONFIRMED" && button("Cancel booking", b, "Cancel")}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Bookings</h1>
        <button onClick={() => setCreating(true)} className="btn flex items-center gap-1.5">
          <Plus size={16} aria-hidden /> New booking
        </button>
      </div>

      {action.error && <ErrorState message={action.error.message} />}

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search size={16} className="absolute top-2.5 left-3 text-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Guest, phone or room"
            aria-label="Search bookings"
            className="input pl-9"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className="input sm:w-48">
          {filters.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <section className="card p-5">
        {rows.length === 0 ? (
          <EmptyState text={bookings.data.length === 0 ? "No bookings yet." : "Nothing matches your search."} />
        ) : (
          <DataTable columns={columns} rows={rows} />
        )}
        {bookings.data.length === 100 && <p className="pt-3 text-sm text-muted">Showing the latest 100 by check-in date.</p>}
      </section>

      {creating && <BookingFormDialog onClose={() => setCreating(false)} />}
      {details && <BookingDetailsDialog booking={details} onClose={() => setDetails(undefined)} />}
      {pending && (
        <ConfirmDialog
          title={`${pending.verb} for ${pending.booking.guest.fullName}, room ${pending.booking.room.number}?`}
          action={pending.verb}
          onConfirm={() => action.mutate(`/bookings/${pending.booking.id}/${paths[pending.verb]}`)}
          onClose={() => setPending(undefined)}
        />
      )}
    </div>
  );
}
