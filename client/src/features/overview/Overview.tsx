import { BedDouble, DoorClosed, DoorOpen, LogIn, LogOut } from "lucide-react";
import { useState } from "react";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import DataTable, { type Column } from "../../components/ui/DataTable";
import StatCard from "../../components/ui/StatCard";
import { EmptyState, ErrorState, Loading } from "../../components/ui/States";
import StatusBadge from "../../components/ui/StatusBadge";
import type { Booking, User } from "../../lib/api";
import { shortDate } from "../../lib/format";
import { type BookingRow, useAction, useBookings, useDashboard, useRooms } from "../../lib/queries";
import RoomStatus from "./RoomStatus";
import TodayList from "./TodayList";

const columns: Column<BookingRow>[] = [
  { header: "Guest", cell: (b) => <span className="font-medium">{b.guest.fullName}</span> },
  { header: "Room", cell: (b) => b.room.number },
  { header: "Check-in", cell: (b) => shortDate(b.checkIn) },
  { header: "Check-out", cell: (b) => shortDate(b.checkOut) },
  { header: "Status", cell: (b) => <StatusBadge status={b.status} /> },
];

type Pending = { title: string; action: string; path: string };

export default function Overview({ user }: { user: User }) {
  const dashboard = useDashboard();
  const rooms = useRooms();
  const bookings = useBookings();
  const action = useAction();
  const [pending, setPending] = useState<Pending>();

  const failed = dashboard.error ?? rooms.error ?? bookings.error;
  const retry = () => Promise.all([dashboard.refetch(), rooms.refetch(), bookings.refetch()]);

  if (!dashboard.data || !rooms.data || !bookings.data) {
    return failed ? <ErrorState message={failed.message} onRetry={retry} /> : <Loading />;
  }

  const summary = dashboard.data;
  // The API has no "newest first" option, so sort what it returns
  const recent = [...bookings.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  const ask = (verb: "Check in" | "Check out", b: Booking) =>
    setPending({
      title: `${verb} ${b.guest.fullName}, room ${b.room.number}?`,
      action: verb,
      path: `/bookings/${b.id}/${verb === "Check in" ? "check-in" : "check-out"}`,
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold">Overview</h1>
        {user.role === "ADMIN" && (
          <p className="text-sm text-muted">
            {summary.occupancy}% occupied, {summary.activeStaff} active staff
          </p>
        )}
      </div>

      {action.error && <ErrorState message={action.error.message} />}
      {failed && <ErrorState message={failed.message} onRetry={retry} />}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total rooms" value={summary.totalRooms} Icon={BedDouble} tone="text-link" />
        <StatCard label="Available" value={summary.available} Icon={DoorOpen} tone="text-ok" />
        <StatCard label="Occupied" value={summary.occupied} Icon={DoorClosed} tone="text-link" />
        <StatCard label="Check-ins to do" value={summary.arrivals.length} Icon={LogIn} tone="text-warn" />
        <StatCard label="Check-outs due" value={summary.departures.length} Icon={LogOut} tone="text-bad" />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-5">
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2">
            <TodayList
              title="Today's check-ins"
              empty="No guests waiting to check in."
              action="Check in"
              items={summary.arrivals}
              disabled={action.isPending}
              onAction={(b) => ask("Check in", b)}
            />
            <TodayList
              title="Today's check-outs"
              empty="No check-outs due."
              action="Check out"
              items={summary.departures}
              disabled={action.isPending}
              onAction={(b) => ask("Check out", b)}
            />
          </div>
          <Card title="Recent bookings">
            {recent.length === 0 ? <EmptyState text="No bookings yet." /> : <DataTable columns={columns} rows={recent} />}
          </Card>
        </div>
        <RoomStatus
          rooms={rooms.data}
          disabled={action.isPending}
          onReady={(r) => action.mutate(`/rooms/${r.id}/ready`)}
        />
      </div>

      {pending && (
        <ConfirmDialog
          title={pending.title}
          action={pending.action}
          onConfirm={() => action.mutate(pending.path)}
          onClose={() => setPending(undefined)}
        />
      )}
    </div>
  );
}
