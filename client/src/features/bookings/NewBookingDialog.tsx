import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { Input, Label, Select } from "../../components/ui/input";
import { api, formatCurrency, today, type Guest, type Room } from "../../lib/api";

interface NewBookingDialogProps {
  open: boolean;
  onClose: () => void;
  defaultRoomId?: string;
  defaultGuestId?: string;
}

export function NewBookingDialog({ open, onClose, defaultRoomId = "", defaultGuestId = "" }: NewBookingDialogProps) {
  const qc = useQueryClient();
  const [roomId, setRoomId] = useState(defaultRoomId);
  const [guestId, setGuestId] = useState(defaultGuestId);
  const [checkIn, setCheckIn] = useState(today());
  const [checkOut, setCheckOut] = useState(() => {
    const d = new Date(today());
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [error, setError] = useState("");

  const { data: rooms = [] } = useQuery({
    queryKey: ["rooms"],
    queryFn: () => api<Room[]>("/rooms"),
    enabled: open,
  });

  const { data: guests = [] } = useQuery({
    queryKey: ["guests", ""],
    queryFn: () => api<Guest[]>("/guests"),
    enabled: open,
  });

  const createBooking = useMutation({
    mutationFn: () => api("/bookings", "POST", { roomId, guestId, checkIn, checkOut }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
      setError("");
      onClose();
    },
    onError: (err: Error) => setError(err.message),
  });

  const availableRooms = rooms.filter((r) => r.status !== "MAINTENANCE");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!roomId || !guestId) {
      setError("Please select both a room and a guest.");
      return;
    }
    createBooking.mutate();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New Booking"
      description="Create a reservation. Overlapping dates are automatically blocked."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div>
          <Label htmlFor="booking-room">Room</Label>
          <Select
            id="booking-room"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            required
          >
            <option value="">Select a room...</option>
            {availableRooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.number} — {r.type} ({formatCurrency(r.pricePerNight)}/night)
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="booking-guest">Guest</Label>
          <Select
            id="booking-guest"
            value={guestId}
            onChange={(e) => setGuestId(e.target.value)}
            required
          >
            <option value="">Select a guest...</option>
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.fullName} ({g.phone})
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="booking-checkin">Check-in</Label>
            <Input
              id="booking-checkin"
              type="date"
              min={today()}
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="booking-checkout">Check-out</Label>
            <Input
              id="booking-checkout"
              type="date"
              min={checkIn || today()}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={createBooking.isPending}>
            {createBooking.isPending ? "Creating..." : "Create Booking"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
