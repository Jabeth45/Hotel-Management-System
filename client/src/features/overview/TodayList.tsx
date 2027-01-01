import Card from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/States";
import type { Booking } from "../../lib/api";
import { shortDate } from "../../lib/format";

type Props = {
  title: string;
  empty: string;
  action: string;
  items: Booking[];
  disabled: boolean;
  onAction: (booking: Booking) => void;
};

export default function TodayList({ title, empty, action, items, disabled, onAction }: Props) {
  return (
    <Card title={title}>
      {items.length === 0 && <EmptyState text={empty} />}
      <ul className="divide-y divide-line">
        {items.map((b) => (
          <li key={b.id} className="flex items-center gap-3 py-3">
            <div className="mr-auto min-w-0">
              <p className="truncate text-sm font-medium">{b.guest.fullName}</p>
              <p className="text-sm text-muted">
                Room {b.room.number}, {shortDate(b.checkIn)} to {shortDate(b.checkOut)}
              </p>
            </div>
            <button onClick={() => onAction(b)} disabled={disabled} className="btn-line shrink-0">
              {action}
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
