import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import Dialog from "../../components/ui/Dialog";
import { api, type Guest, type Room, today } from "../../lib/api";
import { money, nights } from "../../lib/format";
import { useRooms } from "../../lib/queries";

// The same rules as the server, so mistakes show before sending
const schema = z
  .object({
    roomId: z.string().min(1, "Choose a room"),
    fullName: z.string().trim().min(2, "Enter the guest's name").max(100),
    phone: z.string().trim().regex(/^\+?[0-9 ]{7,20}$/, "Use digits, for example +251911000000"),
    checkIn: z.string().min(1, "Choose a date").refine((d) => d >= today(), "Cannot be in the past"),
    checkOut: z.string().min(1, "Choose a date"),
  })
  .refine((v) => v.checkOut > v.checkIn, { path: ["checkOut"], message: "Must be after check-in" });

type Values = z.infer<typeof schema>;

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm text-muted">
      {label}
      <span className="mt-1 block text-text">{children}</span>
      {error && <span className="mt-1 block text-bad">{error}</span>}
    </label>
  );
}

// Pass a room to book that one; leave it out to choose from the list
export default function BookingFormDialog({ room, onClose, onSaved }: { room?: Room; onClose: () => void; onSaved?: () => void }) {
  const queryClient = useQueryClient();
  const rooms = useRooms();
  const choices = (rooms.data ?? []).filter((r) => r.status !== "MAINTENANCE");
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { roomId: room?.id ?? "", fullName: "", phone: "", checkIn: today(), checkOut: "" },
  });

  const save = useMutation({
    mutationFn: async (v: Values) => {
      // Reuse the guest with this phone number, or add them
      const found = await api<Guest[]>(`/guests?q=${encodeURIComponent(v.phone)}`);
      const guest =
        found.find((g) => g.phone === v.phone) ??
        (await api<Guest>("/guests", "POST", { fullName: v.fullName, phone: v.phone }));
      await api("/bookings", "POST", { roomId: v.roomId, guestId: guest.id, checkIn: v.checkIn, checkOut: v.checkOut });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      onSaved?.();
      onClose();
    },
  });

  const [roomId, checkIn, checkOut] = useWatch({ control, name: ["roomId", "checkIn", "checkOut"] });
  const chosen = room ?? choices.find((r) => r.id === roomId);
  const stay = checkIn && checkOut ? nights(checkIn, checkOut) : 0;

  return (
    <Dialog title={room ? `New booking, room ${room.number}` : "New booking"} onClose={onClose}>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate className="space-y-3">
        {!room && (
          <Field label="Room" error={errors.roomId?.message}>
            {/* Registered once the rooms are loaded, so the choice is not lost */}
            <select {...register("roomId")} className="input">
              <option value="">Choose a room</option>
              {choices.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.number}, {r.type}, {money(r.pricePerNight)}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Guest name" error={errors.fullName?.message}>
          <input {...register("fullName")} className="input" autoComplete="off" />
        </Field>
        <Field label="Phone" error={errors.phone?.message}>
          <input {...register("phone")} type="tel" placeholder="+251911000000" className="input" autoComplete="off" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Check-in" error={errors.checkIn?.message}>
            <input {...register("checkIn")} type="date" min={today()} className="input" />
          </Field>
          <Field label="Check-out" error={errors.checkOut?.message}>
            <input {...register("checkOut")} type="date" min={checkIn || today()} className="input" />
          </Field>
        </div>
        {chosen && stay > 0 && (
          <p className="flex justify-between border-t border-line pt-3 text-sm">
            <span className="text-muted">
              {stay} {stay === 1 ? "night" : "nights"}
            </span>
            <span className="font-semibold">{money(stay * Number(chosen.pricePerNight))}</span>
          </p>
        )}
        {save.error && (
          <p role="alert" className="text-sm text-bad">
            {save.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-line">
            Close
          </button>
          <button disabled={save.isPending} className="btn">
            {save.isPending ? "Saving" : "Book room"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
