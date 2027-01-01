import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { BookingStatusBadge } from "../../components/StatusBadge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input, Select } from "../../components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { api, formatDate, today, type Booking, type BookingStatus } from "../../lib/api";
import { NewBookingDialog } from "./NewBookingDialog";

export default function BookingsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | BookingStatus>("ALL");
  const [newOpen, setNewOpen] = useState(false);
  const [error, setError] = useState("");

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => api<Booking[]>("/bookings"),
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "check-in" | "check-out" | "cancel" }) =>
      api(`/bookings/${id}/${action}`, "POST"),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.guest.fullName.toLowerCase().includes(q) ||
        b.guest.phone.toLowerCase().includes(q) ||
        b.room.number.toLowerCase().includes(q) ||
        b.room.type.toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter]);

  const now = today();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Bookings</h1>
          <p className="text-sm text-muted">Manage reservations, check-ins, check-outs, and cancellations</p>
        </div>
        <Button size="sm" onClick={() => setNewOpen(true)}>
          <CalendarPlus className="h-4 w-4" />
          New Booking
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
          <Input
            placeholder="Search guest, phone, or room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "ALL" | BookingStatus)}
          className="sm:w-44"
        >
          <option value="ALL">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CHECKED_IN">Checked In</option>
          <option value="CHECKED_OUT">Checked Out</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Guest</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead>Check-out</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted">
                  Loading bookings...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted">
                  No bookings match your filters.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((b) => {
                const canCheckIn =
                  b.status === "CONFIRMED" && now >= b.checkIn.slice(0, 10) && now < b.checkOut.slice(0, 10);
                return (
                  <TableRow key={b.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{b.guest.fullName}</p>
                      <p className="text-xs text-muted">{b.guest.phone}</p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-foreground">Room {b.room.number}</p>
                      <p className="text-xs text-muted">{b.room.type}</p>
                    </TableCell>
                    <TableCell className="text-muted">{formatDate(b.checkIn)}</TableCell>
                    <TableCell className="text-muted">{formatDate(b.checkOut)}</TableCell>
                    <TableCell>
                      <BookingStatusBadge status={b.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        {b.status === "CONFIRMED" && (
                          <>
                            <Button
                              size="sm"
                              disabled={!canCheckIn || actionMutation.isPending}
                              title={canCheckIn ? "Check in guest" : "Check-in is only allowed during stay dates"}
                              onClick={() => actionMutation.mutate({ id: b.id, action: "check-in" })}
                            >
                              Check In
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={actionMutation.isPending}
                              onClick={() => actionMutation.mutate({ id: b.id, action: "cancel" })}
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                        {b.status === "CHECKED_IN" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={actionMutation.isPending}
                            onClick={() => actionMutation.mutate({ id: b.id, action: "check-out" })}
                          >
                            Check Out
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <NewBookingDialog open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
