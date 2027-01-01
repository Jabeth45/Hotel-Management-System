import { Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import DataTable, { type Column } from "../../components/ui/DataTable";
import { EmptyState, ErrorState, Loading } from "../../components/ui/States";
import type { Guest } from "../../lib/api";
import { useGuests } from "../../lib/queries";
import GuestDetailsDialog from "./GuestDetailsDialog";
import GuestFormDialog from "./GuestFormDialog";

export default function GuestsPage() {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<{ view: "add" } | { view: "details" | "edit"; guest: Guest }>();
  const guests = useGuests(search);

  // Wait for a pause in typing before asking the server
  useEffect(() => {
    const wait = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(wait);
  }, [text]);

  const columns: Column<Guest>[] = [
    { header: "Name", cell: (g) => <span className="font-medium">{g.fullName}</span> },
    { header: "Phone", cell: (g) => g.phone },
    { header: "Email", cell: (g) => g.email ?? <span className="text-muted">None</span> },
    {
      header: "Actions",
      cell: (g) => (
        <div className="flex justify-end gap-2 md:justify-start">
          <button onClick={() => setOpen({ view: "details", guest: g })} className="btn-line">
            Details
          </button>
          <button onClick={() => setOpen({ view: "edit", guest: g })} className="btn-line">
            Edit
          </button>
        </div>
      ),
    },
  ];

  const close = () => setOpen(undefined);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Guests</h1>
        <button onClick={() => setOpen({ view: "add" })} className="btn flex items-center gap-1.5">
          <Plus size={16} aria-hidden /> Add guest
        </button>
      </div>

      <div className="relative sm:max-w-xs">
        <Search size={16} className="absolute top-2.5 left-3 text-muted" aria-hidden />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Name or phone"
          aria-label="Search guests"
          maxLength={100}
          className="input pl-9"
        />
      </div>

      {guests.error && <ErrorState message={guests.error.message} onRetry={() => guests.refetch()} />}
      {guests.isPending && <Loading />}
      {guests.data && (
        <section className="card p-5">
          {guests.data.length === 0 ? (
            <EmptyState text={search ? "No guest matches your search." : "No guests yet."} />
          ) : (
            <DataTable columns={columns} rows={guests.data} />
          )}
          {guests.data.length === 50 && <p className="pt-3 text-sm text-muted">Showing the first 50. Search to narrow the list.</p>}
        </section>
      )}

      {open?.view === "add" && <GuestFormDialog onClose={close} />}
      {open?.view === "edit" && <GuestFormDialog guest={open.guest} onClose={close} />}
      {open?.view === "details" && (
        <GuestDetailsDialog guest={open.guest} onClose={close} onEdit={() => setOpen({ view: "edit", guest: open.guest })} />
      )}
    </div>
  );
}
