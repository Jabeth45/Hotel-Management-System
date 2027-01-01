import Dialog from "../../components/ui/Dialog";
import StatusBadge from "../../components/ui/StatusBadge";
import { money, nights, shortDate } from "../../lib/format";
import type { BookingRow } from "../../lib/queries";

export default function BookingDetailsDialog({ booking: b, onClose }: { booking: BookingRow; onClose: () => void }) {
  const stay = nights(b.checkIn, b.checkOut);
  const lines = [
    ["Guest", b.guest.fullName],
    ["Phone", b.guest.phone],
    ["Room", `${b.room.number}, ${b.room.type}`],
    ["Check-in", shortDate(b.checkIn)],
    ["Check-out", shortDate(b.checkOut)],
    ["Nights", String(stay)],
    ["Price per night", money(b.nightlyRate)],
    ["Total", money(stay * Number(b.nightlyRate))],
    ["Booked on", shortDate(b.createdAt)],
  ];

  return (
    <Dialog title="Booking details" onClose={onClose}>
      <StatusBadge status={b.status} />
      <dl className="my-3 divide-y divide-line text-sm">
        {lines.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{term}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex justify-end">
        <button onClick={onClose} className="btn-line">
          Close
        </button>
      </div>
    </Dialog>
  );
}
