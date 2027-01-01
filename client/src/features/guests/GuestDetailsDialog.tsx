import Dialog from "../../components/ui/Dialog";
import { EmptyState, ErrorState, Loading } from "../../components/ui/States";
import StatusBadge from "../../components/ui/StatusBadge";
import type { Guest } from "../../lib/api";
import { money, nights, shortDate } from "../../lib/format";
import { useBookings } from "../../lib/queries";

type Props = { guest: Guest; onClose: () => void; onEdit: () => void };

export default function GuestDetailsDialog({ guest, onClose, onEdit }: Props) {
  const bookings = useBookings();
  const history = (bookings.data ?? []).filter((b) => b.guest.id === guest.id);

  return (
    <Dialog title={guest.fullName} onClose={onClose}>
      <p className="text-sm">{guest.phone}</p>
      <p className="text-sm text-muted">{guest.email ?? "No email"}</p>

      <h3 className="mt-4 font-semibold">Booking history</h3>
      {bookings.isPending && <Loading />}
      {bookings.error && <ErrorState message={bookings.error.message} />}
      {bookings.data && history.length === 0 && <EmptyState text="No bookings found." />}
      <ul className="divide-y divide-line">
        {history.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span>
              Room {b.room.number}, {shortDate(b.checkIn)} to {shortDate(b.checkOut)}
              <span className="block text-muted">{money(nights(b.checkIn, b.checkOut) * Number(b.nightlyRate))}</span>
            </span>
            <StatusBadge status={b.status} />
          </li>
        ))}
      </ul>
      {bookings.data?.length === 100 && <p className="text-sm text-muted">Only the latest 100 bookings are searched.</p>}

      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="btn-line">
          Close
        </button>
        <button onClick={onEdit} className="btn">
          Edit guest
        </button>
      </div>
    </Dialog>
  );
}
