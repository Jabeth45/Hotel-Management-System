import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BedDouble,
  CalendarPlus,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  LogIn,
  LogOut,
  Percent,
  Sparkles,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookingStatusBadge, RoomStatusBadge } from "../../components/StatusBadge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { api, formatDate, type Booking, type Room, type Summary } from "../../lib/api";
import { NewBookingDialog } from "../bookings/NewBookingDialog";

export default function OverviewPage() {
  const qc = useQueryClient();
  const [bookingOpen, setBookingOpen] = useState(false);
  const [actionError, setActionError] = useState("");

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<Summary>("/dashboard"),
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => api<Booking[]>("/bookings"),
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ["rooms"],
    queryFn: () => api<Room[]>("/rooms"),
  });

  const checkInMutation = useMutation({
    mutationFn: (id: string) => api(`/bookings/${id}/check-in`, "POST"),
    onSuccess: () => {
      setActionError("");
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (e: Error) => setActionError(e.message),
  });

  const checkOutMutation = useMutation({
    mutationFn: (id: string) => api(`/bookings/${id}/check-out`, "POST"),
    onSuccess: () => {
      setActionError("");
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (e: Error) => setActionError(e.message),
  });

  const markReadyMutation = useMutation({
    mutationFn: (id: string) => api(`/rooms/${id}/ready`, "POST"),
    onSuccess: () => {
      setActionError("");
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (e: Error) => setActionError(e.message),
  });

  if (loadingSummary || !summary) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-border/60" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  const occupancyRate =
    summary.occupancy ??
    (summary.totalRooms > 0 ? Math.round((summary.occupied / summary.totalRooms) * 100) : 0);

  const maintenanceCount = rooms.filter((r) => r.status === "MAINTENANCE").length;

  const roomChartData = [
    { name: "Available", count: summary.available, color: "#16A34A" },
    { name: "Occupied", count: summary.occupied, color: "#2563EB" },
    { name: "Cleaning", count: summary.cleaning, color: "#D97706" },
    { name: "Maintenance", count: maintenanceCount, color: "#DC2626" },
  ];

  const cleaningRooms = rooms.filter((r) => r.status === "CLEANING");
  const recentBookings = bookings.slice(0, 6);

  const kpis = [
    {
      label: "Total Rooms",
      value: summary.totalRooms,
      sub: `${summary.cleaning} cleaning`,
      icon: BedDouble,
      tone: "text-foreground",
    },
    {
      label: "Available Rooms",
      value: summary.available,
      sub: "Ready for check-in",
      icon: DoorOpen,
      tone: "text-emerald-600",
    },
    {
      label: "Occupied Rooms",
      value: summary.occupied,
      sub: `${occupancyRate}% occupancy rate`,
      icon: DoorClosed,
      tone: "text-primary",
    },
    {
      label: "Occupancy Rate",
      value: `${occupancyRate}%`,
      sub: `${summary.arrivals.length} arrivals · ${summary.departures.length} departures`,
      icon: Percent,
      tone: "text-primary",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Overview</h1>
          <p className="text-sm text-muted">Daily front-desk snapshot and room operations</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/rooms">
            <Button variant="outline" size="sm">
              <BedDouble className="h-4 w-4" />
              Rooms
            </Button>
          </Link>
          <Link to="/guests">
            <Button variant="outline" size="sm">
              <Users className="h-4 w-4" />
              Guests
            </Button>
          </Link>
          <Button size="sm" onClick={() => setBookingOpen(true)}>
            <CalendarPlus className="h-4 w-4" />
            New Booking
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">{kpi.label}</span>
                  <div className="rounded-lg bg-background p-2 text-muted">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className={`mt-2 text-2xl font-semibold tracking-tight ${kpi.tone}`}>{kpi.value}</p>
                <p className="mt-1 text-xs text-muted">{kpi.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Today's Arrivals & Departures */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <LogIn className="h-4 w-4 text-primary" />
                Today&apos;s Check-ins ({summary.arrivals.length})
              </CardTitle>
              <CardDescription>Confirmed arrivals scheduled for today</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {summary.arrivals.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted">
                No pending arrivals for today.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {summary.arrivals.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{b.guest.fullName}</p>
                      <p className="text-xs text-muted">
                        Room {b.room.number} · {b.room.type} · Until {formatDate(b.checkOut)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => checkInMutation.mutate(b.id)}
                      disabled={checkInMutation.isPending}
                    >
                      Check In
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <LogOut className="h-4 w-4 text-amber-600" />
                Today&apos;s Check-outs ({summary.departures.length})
              </CardTitle>
              <CardDescription>Checked-in guests due for departure</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {summary.departures.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted">
                No pending departures for today.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {summary.departures.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{b.guest.fullName}</p>
                      <p className="text-xs text-muted">
                        Room {b.room.number} · {b.room.type} · Since {formatDate(b.checkIn)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => checkOutMutation.mutate(b.id)}
                      disabled={checkOutMutation.isPending}
                    >
                      Check Out
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Room Status Chart + Cleaning Queue + Recent Bookings */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle>Room Status</CardTitle>
              <CardDescription>Live inventory breakdown</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roomChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "#F8FAFC" }}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {roomChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {cleaningRooms.length > 0 && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  Needs Cleaning ({cleaningRooms.length})
                </p>
                <div className="space-y-2">
                  {cleaningRooms.slice(0, 4).map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-lg bg-background px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-foreground">Room {r.number}</span>
                        <RoomStatusBadge status={r.status} />
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markReadyMutation.mutate(r.id)}
                        disabled={markReadyMutation.isPending}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Ready
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>Latest reservations across all rooms</CardDescription>
            </div>
            <Link to="/bookings" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentBookings.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted">
                No bookings yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {recentBookings.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{b.guest.fullName}</p>
                      <p className="text-xs text-muted">
                        Room {b.room.number} ({b.room.type}) · {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                      </p>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <NewBookingDialog open={bookingOpen} onClose={() => setBookingOpen(false)} />
    </div>
  );
}
