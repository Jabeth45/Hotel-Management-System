import {
  Accessibility, Bath, BedDouble, Check, Coffee, Layers, type LucideIcon, Maximize, Pencil, Plus, Sofa, Tv, Utensils, X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type Room, type RoomDetails, today, type User } from "../../lib/api";
import { money } from "../../lib/format";
import BookingFormDialog from "../bookings/BookingFormDialog";
import Calendar from "./Calendar";
import { RoomDialog } from "./Dialogs";

const date = (value: string) =>
  new Date(value).toLocaleDateString("en", { day: "2-digit", month: "short", timeZone: "UTC" });

function Chip({ Icon, text }: { Icon: LucideIcon; text: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs">
      <Icon size={14} aria-hidden /> {text}
    </span>
  );
}

export default function RoomsPage({ user, search }: { user: User; search: string }) {
  const [rooms, setRooms] = useState<Room[]>();
  const [selected, setSelected] = useState("");
  const [room, setRoom] = useState<RoomDetails>();
  const [photo, setPhoto] = useState(0);
  const [dialog, setDialog] = useState<"booking" | "add" | "edit">();
  const [message, setMessage] = useState("");

  const loadRooms = useCallback(async () => {
    try {
      const list = await api<Room[]>("/rooms");
      setRooms(list);
      // Start on the first room that has details filled in
      setSelected((id) => id || (list.find((r) => r.images.length) ?? list[0])?.id || "");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }, []);

  const loadRoom = useCallback(async () => {
    if (!selected) return;
    try {
      setRoom(await api<RoomDetails>(`/rooms/${selected}`));
    } catch (e) {
      setMessage((e as Error).message);
    }
  }, [selected]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  useEffect(() => {
    setPhoto(0);
    loadRoom();
  }, [loadRoom]);

  // Apply a search once, so later reloads keep the room you picked
  const applied = useRef("");
  useEffect(() => {
    if (!search || !rooms || applied.current === search) return;
    applied.current = search;
    const match = rooms.find((r) => r.number.toLowerCase() === search.toLowerCase());
    if (match) setSelected(match.id);
    setMessage(match ? "" : `No room ${search}`);
  }, [search, rooms]);

  const act = async (path: string) => {
    setMessage("");
    try {
      await api(path, "POST");
    } catch (e) {
      setMessage((e as Error).message);
    }
    await Promise.all([loadRoom(), loadRooms()]);
  };

  const saved = async (id?: string) => {
    setDialog(undefined);
    await loadRooms();
    if (id && id !== selected) setSelected(id);
    else await loadRoom();
  };

  const admin = user.role === "ADMIN";
  const upcoming = (room?.bookings ?? [])
    .filter((b) => b.status !== "CHECKED_OUT" && b.checkOut.slice(0, 10) >= today())
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  const features: [LucideIcon, string, string | null][] = room
    ? [
        [Sofa, "Bedroom", room.meeting],
        [BedDouble, "Bed type and others", room.bedType],
        [Tv, "Technology", room.technology],
        [Bath, "Bathroom", room.bathroom],
        [Accessibility, "Accessibility", room.accessibility],
        [Utensils, "Kitchen", room.kitchen],
      ]
    : [];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-semibold">Room view and details</h1>
        {admin && (
          <>
            {room && (
              <button onClick={() => setDialog("edit")} className="btn-line flex items-center gap-1.5">
                <Pencil size={14} /> Edit
              </button>
            )}
            <button onClick={() => setDialog("add")} className="btn-line flex items-center gap-1.5">
              <Plus size={14} /> Add room
            </button>
          </>
        )}
        <label className="flex items-center gap-2 text-sm font-medium whitespace-nowrap">
          Room No
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className="input w-28">
            {rooms?.map((r) => (
              <option key={r.id} value={r.id}>
                {r.number}
              </option>
            ))}
          </select>
        </label>
      </div>

      {message && (
        <p role="alert" className="alert">
          {message}
        </p>
      )}
      {!room && <p className="text-muted">{rooms?.length === 0 ? "No rooms yet." : "Loading..."}</p>}

      {room && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
          <section className="relative h-80 overflow-hidden rounded-2xl bg-soft lg:h-96">
            {room.images[photo] ? (
              <img src={room.images[photo]} alt={`Room ${room.number}`} className="size-full object-cover" />
            ) : (
              <div className="grid size-full place-items-center text-muted">
                <BedDouble size={64} aria-label="No photo yet" />
              </div>
            )}
            <div className="absolute top-3 right-3 flex flex-wrap justify-end gap-2">
              {room.sizeSqft && <Chip Icon={Maximize} text={`${room.sizeSqft} sq. ft`} />}
              <Chip Icon={BedDouble} text={room.type} />
              <Chip Icon={Layers} text={`Floor ${room.floor}`} />
            </div>
            <div className="absolute bottom-3 left-3 flex gap-2">
              {room.images.length > 1 &&
                room.images.map((src, i) => (
                  <button
                    key={src}
                    onClick={() => setPhoto(i)}
                    aria-label={`Photo ${i + 1}`}
                    className={`h-14 w-20 cursor-pointer overflow-hidden rounded-lg border-2 ${i === photo ? "border-accent" : "border-white/70"}`}
                  >
                    <img src={src} alt="" className="size-full object-cover" />
                  </button>
                ))}
            </div>
          </section>

          <section className="card p-4">
            <h2 className="mb-1 font-semibold">Room features</h2>
            <ul className="divide-y divide-line">
              {features.map(([Icon, title, text]) => (
                <li key={title} className="flex items-center gap-3 py-2.5 xl:py-3">
                  <span className="rounded-full bg-soft p-2">
                    <Icon size={16} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{title}</span>
                    <span className="block truncate text-xs text-muted">{text ?? "Not set"}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
            <section className="card p-5">
              <h2 className="mb-3 font-semibold">Details and description</h2>
              <div className="grid gap-5 md:grid-cols-2">
                <dl className="space-y-3 text-sm">
                  {[
                    ["Type", room.type],
                    ["Status", room.status.toLowerCase()],
                    ["Capacity", `${room.capacityAdults} adults, ${room.capacityChildren} ${room.capacityChildren === 1 ? "child" : "children"}`],
                    ["Price", `${money(room.pricePerNight)} per night`],
                  ].map(([term, value]) => (
                    <div key={term} className="flex gap-2">
                      <dt className="font-medium">{term}:</dt>
                      <dd className="text-muted">{value}</dd>
                    </div>
                  ))}
                  {room.status === "CLEANING" && (
                    <button onClick={() => act(`/rooms/${room.id}/ready`)} className="btn-line">
                      Mark as ready
                    </button>
                  )}
                </dl>
                <Calendar key={room.id} bookings={room.bookings} />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted">{room.description ?? "No description yet."}</p>
            </section>

            <section className="card flex flex-col p-3">
              <div className="grid flex-1 place-items-center rounded-xl bg-soft py-10">
                <Coffee size={56} className="text-link" aria-hidden />
              </div>
              <p className="p-2 text-sm font-medium">{room.perk ?? "No extras with this room"}</p>
            </section>
          </div>

          <section className="card flex flex-col p-4">
            <h2 className="mb-2 font-semibold">Advance booking</h2>
            <ul className="flex-1 divide-y divide-line">
              {upcoming.length === 0 && <li className="py-3 text-sm text-muted">No upcoming bookings.</li>}
              {upcoming.slice(0, 4).map((b) => (
                <li key={b.id} className="flex items-center gap-2 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{b.guest.fullName}</span>
                    <span className="block text-xs text-muted">
                      {date(b.checkIn)} to {date(b.checkOut)}
                    </span>
                  </span>
                  {b.status === "CHECKED_IN" && (
                    <button onClick={() => act(`/bookings/${b.id}/check-out`)} className="btn-line">
                      Check out
                    </button>
                  )}
                  {b.status === "CONFIRMED" && b.checkIn.slice(0, 10) <= today() && (
                    <button onClick={() => act(`/bookings/${b.id}/check-in`)} aria-label="Check in" title="Check in" className="btn-line">
                      <Check size={14} />
                    </button>
                  )}
                  {b.status === "CONFIRMED" && (
                    <button
                      onClick={() => confirm(`Cancel ${b.guest.fullName}'s booking?`) && act(`/bookings/${b.id}/cancel`)}
                      aria-label="Cancel booking"
                      title="Cancel booking"
                      className="btn-line"
                    >
                      <X size={14} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <button onClick={() => setDialog("booking")} disabled={room.status === "MAINTENANCE"} className="btn mt-3">
              New booking
            </button>
          </section>
        </div>
      )}

      {dialog === "booking" && room && <BookingFormDialog room={room} onClose={() => setDialog(undefined)} onSaved={() => saved()} />}
      {dialog === "add" && <RoomDialog onClose={() => setDialog(undefined)} onSaved={saved} />}
      {dialog === "edit" && room && <RoomDialog room={room} onClose={() => setDialog(undefined)} onSaved={saved} />}
    </>
  );
}
