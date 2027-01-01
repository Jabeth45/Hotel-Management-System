import { Link } from "react-router";
import Card from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/States";
import StatusBadge from "../../components/ui/StatusBadge";
import type { Room } from "../../lib/api";

type Props = { rooms: Room[]; disabled: boolean; onReady: (room: Room) => void };

export default function RoomStatus({ rooms, disabled, onReady }: Props) {
  return (
    <Card title="Room status">
      {rooms.length === 0 && <EmptyState text="No rooms yet." />}
      <ul className="divide-y divide-line">
        {rooms.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
            <Link to={`/rooms?room=${encodeURIComponent(r.number)}`} className="mr-auto min-w-0 hover:text-link">
              <span className="block text-sm font-medium">Room {r.number}</span>
              <span className="block truncate text-sm text-muted">{r.type}</span>
            </Link>
            <StatusBadge status={r.status} />
            {r.status === "CLEANING" && (
              <button onClick={() => onReady(r)} disabled={disabled} className="btn-line">
                Mark ready
              </button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
