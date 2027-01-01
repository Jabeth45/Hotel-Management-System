import type { BookingStatus, RoomStatus } from "../lib/api";
import { Badge } from "./ui/badge";

const roomConfig: Record<RoomStatus, { label: string; variant: "success" | "default" | "warning" | "danger" }> = {
  AVAILABLE: { label: "Available", variant: "success" },
  OCCUPIED: { label: "Occupied", variant: "default" },
  CLEANING: { label: "Cleaning", variant: "warning" },
  MAINTENANCE: { label: "Maintenance", variant: "danger" },
};

const bookingConfig: Record<BookingStatus, { label: string; variant: "default" | "success" | "neutral" | "danger" }> = {
  CONFIRMED: { label: "Confirmed", variant: "default" },
  CHECKED_IN: { label: "Checked In", variant: "success" },
  CHECKED_OUT: { label: "Checked Out", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
  const cfg = roomConfig[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const cfg = bookingConfig[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
