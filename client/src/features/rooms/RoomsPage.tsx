import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BedDouble, CheckCircle2, Eye, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { BookingStatusBadge, RoomStatusBadge } from "../../components/StatusBadge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Dialog } from "../../components/ui/dialog";
import { Input, Label, Select, Textarea } from "../../components/ui/input";
import { api, formatCurrency, formatDate, type Room, type RoomDetails, type RoomStatus, type User } from "../../lib/api";

interface RoomsPageProps {
  user: User;
}

export default function RoomsPage({ user }: RoomsPageProps) {
  const qc = useQueryClient();
  const isAdmin = user.role === "ADMIN";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | RoomStatus>("ALL");
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [error, setError] = useState("");

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ["rooms"],
    queryFn: () => api<Room[]>("/rooms"),
  });

  const { data: roomDetails } = useQuery({
    queryKey: ["room", selectedRoomId],
    queryFn: () => api<RoomDetails>(`/rooms/${selectedRoomId}`),
    enabled: Boolean(selectedRoomId),
  });

  const markReady = useMutation({
    mutationFn: (id: string) => api(`/rooms/${id}/ready`, "POST"),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["rooms"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const deleteRoom = useMutation({
    mutationFn: (id: string) => api(`/rooms/${id}`, "DELETE"),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["rooms"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!q) return true;
      return r.number.toLowerCase().includes(q) || r.type.toLowerCase().includes(q);
    });
  }, [rooms, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Rooms</h1>
          <p className="text-sm text-muted">Room inventory, status, pricing, and housekeeping readiness</p>
        </div>
        {isAdmin && (
          <Button
            size="sm"
            onClick={() => {
              setEditingRoom(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Room
          </Button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
          <Input
            placeholder="Search room number or type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "ALL" | RoomStatus)}
          className="sm:w-44"
        >
          <option value="ALL">All Statuses</option>
          <option value="AVAILABLE">Available</option>
          <option value="OCCUPIED">Occupied</option>
          <option value="CLEANING">Cleaning</option>
          <option value="MAINTENANCE">Maintenance</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-border bg-surface" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted">
            No rooms match your search.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((room) => (
            <Card key={room.id} className="flex flex-col justify-between transition-colors hover:border-slate-300">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-foreground">Room {room.number}</span>
                      <span className="text-xs text-muted">Floor {room.floor}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted">{room.type}</p>
                  </div>
                  <RoomStatusBadge status={room.status} />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {room.capacityAdults} adults
                    {room.capacityChildren > 0 ? `, ${room.capacityChildren} children` : ""}
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrency(room.pricePerNight)}
                    <span className="text-xs font-normal text-muted">/night</span>
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSelectedRoomId(room.id)}>
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </Button>
                  {room.status === "CLEANING" && (
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => markReady.mutate(room.id)}
                      disabled={markReady.isPending}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Ready
                    </Button>
                  )}
                  {isAdmin && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingRoom(room);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit room ${room.number}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm(`Delete room ${room.number}?`)) {
                            deleteRoom.mutate(room.id);
                          }
                        }}
                        aria-label={`Delete room ${room.number}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Room Details Dialog */}
      <Dialog
        open={Boolean(selectedRoomId)}
        onClose={() => setSelectedRoomId(null)}
        title={roomDetails ? `Room ${roomDetails.number} — ${roomDetails.type}` : "Room Details"}
        description={roomDetails ? `Floor ${roomDetails.floor} · ${formatCurrency(roomDetails.pricePerNight)}/night` : undefined}
        className="max-w-xl"
      >
        {roomDetails && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <RoomStatusBadge status={roomDetails.status} />
              {roomDetails.bedType && (
                <span className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-0.5 text-xs text-muted">
                  <BedDouble className="h-3.5 w-3.5" />
                  {roomDetails.bedType}
                </span>
              )}
              {roomDetails.sizeSqft && (
                <span className="rounded-md bg-background px-2 py-0.5 text-xs text-muted">
                  {roomDetails.sizeSqft} sq ft
                </span>
              )}
            </div>

            {roomDetails.description && <p className="text-sm text-muted">{roomDetails.description}</p>}

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Active &amp; Upcoming Bookings
              </h4>
              {roomDetails.bookings.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-4 text-center text-xs text-muted">
                  No bookings recorded for this room.
                </p>
              ) : (
                <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                  {roomDetails.bookings.map((b) => (
                    <div key={b.id} className="flex items-center justify-between px-3 py-2.5 text-xs">
                      <div>
                        <p className="font-medium text-foreground">{b.guest.fullName}</p>
                        <p className="text-muted">
                          {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                        </p>
                      </div>
                      <BookingStatusBadge status={b.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>

      {/* Add / Edit Room Dialog (Admin) */}
      <RoomFormDialog
        open={formOpen}
        room={editingRoom}
        onClose={() => setFormOpen(false)}
      />
    </div>
  );
}

function RoomFormDialog({
  open,
  room,
  onClose,
}: {
  open: boolean;
  room: Room | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [number, setNumber] = useState(room?.number ?? "");
  const [type, setType] = useState(room?.type ?? "");
  const [floor, setFloor] = useState(String(room?.floor ?? 1));
  const [pricePerNight, setPricePerNight] = useState(room?.pricePerNight ?? "120");
  const [status, setStatus] = useState<RoomStatus>(room?.status ?? "AVAILABLE");
  const [capacityAdults, setCapacityAdults] = useState(String(room?.capacityAdults ?? 2));
  const [bedType, setBedType] = useState(room?.bedType ?? "");
  const [description, setDescription] = useState(room?.description ?? "");
  const [error, setError] = useState("");

  // Sync form when dialog opens with a different room
  const [lastId, setLastId] = useState<string | null>(null);
  const currentId = room?.id ?? "__new__";
  if (open && lastId !== currentId) {
    setLastId(currentId);
    setNumber(room?.number ?? "");
    setType(room?.type ?? "");
    setFloor(String(room?.floor ?? 1));
    setPricePerNight(room?.pricePerNight ?? "120");
    setStatus(room?.status ?? "AVAILABLE");
    setCapacityAdults(String(room?.capacityAdults ?? 2));
    setBedType(room?.bedType ?? "");
    setDescription(room?.description ?? "");
    setError("");
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        number: number.trim(),
        type: type.trim(),
        floor: Number(floor),
        pricePerNight: Number(pricePerNight),
        status,
        capacityAdults: Number(capacityAdults),
        ...(bedType.trim() ? { bedType: bedType.trim() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
      };
      return room ? api(`/rooms/${room.id}`, "PATCH", payload) : api("/rooms", "POST", payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rooms"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    saveMutation.mutate();
  };

  return (
    <Dialog open={open} onClose={onClose} title={room ? `Edit Room ${room.number}` : "Add Room"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="room-number">Room Number</Label>
            <Input id="room-number" value={number} onChange={(e) => setNumber(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="room-floor">Floor</Label>
            <Input id="room-floor" type="number" min={0} value={floor} onChange={(e) => setFloor(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="room-type">Type</Label>
            <Input id="room-type" placeholder="Deluxe King" value={type} onChange={(e) => setType(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="room-price">Price / Night ($)</Label>
            <Input
              id="room-price"
              type="number"
              min={1}
              step="0.01"
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="room-status">Status</Label>
            <Select id="room-status" value={status} onChange={(e) => setStatus(e.target.value as RoomStatus)}>
              <option value="AVAILABLE">Available</option>
              <option value="OCCUPIED">Occupied</option>
              <option value="CLEANING">Cleaning</option>
              <option value="MAINTENANCE">Maintenance</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="room-adults">Max Adults</Label>
            <Input
              id="room-adults"
              type="number"
              min={1}
              max={20}
              value={capacityAdults}
              onChange={(e) => setCapacityAdults(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="room-bed">Bed Type (optional)</Label>
          <Input id="room-bed" placeholder="1 King Bed" value={bedType} onChange={(e) => setBedType(e.target.value)} />
        </div>

        <div>
          <Label htmlFor="room-desc">Description (optional)</Label>
          <Textarea id="room-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : room ? "Save Changes" : "Add Room"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
