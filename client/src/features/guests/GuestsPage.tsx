import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History, Mail, Pencil, Phone, Plus, Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { BookingStatusBadge } from "../../components/StatusBadge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Dialog } from "../../components/ui/dialog";
import { Input, Label } from "../../components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { api, formatDate, type Booking, type Guest } from "../../lib/api";

export default function GuestsPage() {
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [historyGuest, setHistoryGuest] = useState<Guest | null>(null);

  const { data: guests = [], isLoading } = useQuery({
    queryKey: ["guests", search],
    queryFn: () => api<Guest[]>(`/guests${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""}`),
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => api<Booking[]>("/bookings"),
  });

  const guestBookings = useMemo(() => {
    if (!historyGuest) return [];
    return bookings.filter((b) => b.guest.id === historyGuest.id);
  }, [bookings, historyGuest]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Guests</h1>
          <p className="text-sm text-muted">Guest directory, contact details, and booking history</p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingGuest(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Guest
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
        <Input
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Guest Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-sm text-muted">
                  Loading guests...
                </TableCell>
              </TableRow>
            ) : guests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-sm text-muted">
                  No guests found.
                </TableCell>
              </TableRow>
            ) : (
              guests.map((g) => (
                <TableRow key={g.id}>
                  <TableCell className="font-medium text-foreground">{g.fullName}</TableCell>
                  <TableCell className="text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" />
                      {g.phone}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted">
                    {g.email ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {g.email}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => setHistoryGuest(g)}>
                        <History className="h-3.5 w-3.5" />
                        History
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingGuest(g);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit ${g.fullName}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <GuestFormDialog
        open={formOpen}
        guest={editingGuest}
        onClose={() => setFormOpen(false)}
      />

      <Dialog
        open={Boolean(historyGuest)}
        onClose={() => setHistoryGuest(null)}
        title={historyGuest ? `${historyGuest.fullName} — Booking History` : "Booking History"}
        description={historyGuest ? historyGuest.phone : undefined}
      >
        {guestBookings.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted">
            No bookings found for this guest.
          </p>
        ) : (
          <div className="max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {guestBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between px-3 py-2.5 text-xs">
                <div>
                  <p className="font-medium text-foreground">
                    Room {b.room.number} ({b.room.type})
                  </p>
                  <p className="text-muted">
                    {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                  </p>
                </div>
                <BookingStatusBadge status={b.status} />
              </div>
            ))}
          </div>
        )}
      </Dialog>
    </div>
  );
}

function GuestFormDialog({
  open,
  guest,
  onClose,
}: {
  open: boolean;
  guest: Guest | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [fullName, setFullName] = useState(guest?.fullName ?? "");
  const [phone, setPhone] = useState(guest?.phone ?? "");
  const [email, setEmail] = useState(guest?.email ?? "");
  const [error, setError] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);

  const currentId = guest?.id ?? "__new__";
  if (open && lastId !== currentId) {
    setLastId(currentId);
    setFullName(guest?.fullName ?? "");
    setPhone(guest?.phone ?? "");
    setEmail(guest?.email ?? "");
    setError("");
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
      };
      return guest ? api(`/guests/${guest.id}`, "PATCH", payload) : api("/guests", "POST", payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guests"] });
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
    <Dialog open={open} onClose={onClose} title={guest ? "Edit Guest" : "Add Guest"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div>
          <Label htmlFor="guest-name">Full Name</Label>
          <Input
            id="guest-name"
            placeholder="Abebe Bikila"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>

        <div>
          <Label htmlFor="guest-phone">Phone</Label>
          <Input
            id="guest-phone"
            placeholder="+251 911 234 567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>

        <div>
          <Label htmlFor="guest-email">Email (optional)</Label>
          <Input
            id="guest-email"
            type="email"
            placeholder="guest@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : guest ? "Save Changes" : "Add Guest"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
