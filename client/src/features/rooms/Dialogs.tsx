import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { api, type Guest, type Room, today } from "../../lib/api";

type Values = Record<string, string>;

function FormDialog(props: { title: string; onClose: () => void; save: (v: Values) => Promise<void>; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Values;
    setBusy(true);
    setError("");
    try {
      await props.save(values);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  };

  return (
    <dialog ref={ref} onClose={props.onClose}>
      <h2 className="mb-4 text-lg font-semibold">{props.title}</h2>
      <form onSubmit={submit} className="space-y-3">
        {props.children}
        {error && (
          <p role="alert" className="text-sm text-bad">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={props.onClose} className="btn-line">
            Close
          </button>
          <button disabled={busy} className="btn">
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm text-muted">
      {label}
      <input {...input} className="input mt-1 text-text" />
    </label>
  );
}

type BookingProps = { room?: Room; rooms?: Room[]; onClose: () => void; onSaved: () => void };

// Pass one room, or a list to choose from
export function BookingDialog({ room, rooms = [], onClose, onSaved }: BookingProps) {
  const save = async (v: Values) => {
    const phone = v.phone.trim();
    const found = await api<Guest[]>(`/guests?q=${encodeURIComponent(phone)}`);
    const guest =
      found.find((g) => g.phone === phone) ??
      (await api<Guest>("/guests", "POST", { fullName: v.fullName, phone }));
    await api("/bookings", "POST", { roomId: room?.id ?? v.roomId, guestId: guest.id, checkIn: v.checkIn, checkOut: v.checkOut });
    onSaved();
  };

  return (
    <FormDialog title={room ? `New booking, room ${room.number}` : "New booking"} onClose={onClose} save={save}>
      {!room && (
        <label className="block text-sm text-muted">
          Room
          <select name="roomId" required className="input mt-1 text-text">
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.number}, {r.type}
              </option>
            ))}
          </select>
        </label>
      )}
      <Field label="Guest name" name="fullName" required minLength={2} />
      <Field label="Phone" name="phone" type="tel" required placeholder="+251911000000" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Check-in" name="checkIn" type="date" required min={today()} />
        <Field label="Check-out" name="checkOut" type="date" required min={today()} />
      </div>
    </FormDialog>
  );
}

type RoomProps = { room?: Room; onClose: () => void; onSaved: (id: string) => void };

export function RoomDialog({ room, onClose, onSaved }: RoomProps) {
  const save = async (v: Values) => {
    const data = {
      number: v.number,
      type: v.type,
      floor: Number(v.floor),
      pricePerNight: Number(v.pricePerNight),
      sizeSqft: v.sizeSqft ? Number(v.sizeSqft) : undefined,
      bedType: v.bedType,
      description: v.description,
      images: v.images.split(/\s+/).filter(Boolean),
    };
    const saved = await api<Room>(room ? `/rooms/${room.id}` : "/rooms", room ? "PATCH" : "POST", data);
    onSaved(saved.id);
  };

  return (
    <FormDialog title={room ? `Edit room ${room.number}` : "Add room"} onClose={onClose} save={save}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Room number" name="number" required defaultValue={room?.number} />
        <Field label="Type" name="type" required defaultValue={room?.type} />
        <Field label="Floor" name="floor" type="number" min={0} required defaultValue={room?.floor} />
        <Field label="Price per night" name="pricePerNight" type="number" min={1} step="0.01" required defaultValue={room?.pricePerNight} />
        <Field label="Size (sq ft)" name="sizeSqft" type="number" min={1} defaultValue={room?.sizeSqft ?? ""} />
        <Field label="Bed type" name="bedType" defaultValue={room?.bedType ?? ""} />
      </div>
      <label className="block text-sm text-muted">
        Description
        <textarea name="description" rows={3} defaultValue={room?.description ?? ""} className="input mt-1 text-text" />
      </label>
      <Field label="Photos (/rooms/file.jpg or https links, separated by spaces)" name="images" defaultValue={room?.images.join(" ")} />
    </FormDialog>
  );
}
