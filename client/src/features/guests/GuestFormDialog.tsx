import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Dialog from "../../components/ui/Dialog";
import { api, type Guest } from "../../lib/api";

// The same rules as the server
const schema = z.object({
  fullName: z.string().trim().min(2, "Enter the guest's name").max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ]{7,20}$/, "Use digits, for example +251911000000"),
  email: z.union([z.literal(""), z.email("Check the email address")]),
});
type Values = z.infer<typeof schema>;

const fields = [
  { name: "fullName", label: "Name", type: "text" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "email", label: "Email (optional)", type: "email" },
] as const;

export default function GuestFormDialog({ guest, onClose }: { guest?: Guest; onClose: () => void }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: guest?.fullName ?? "", phone: guest?.phone ?? "", email: guest?.email ?? "" },
  });

  const save = useMutation({
    mutationFn: ({ email, ...rest }: Values) =>
      api(guest ? `/guests/${guest.id}` : "/guests", guest ? "PATCH" : "POST", email ? { ...rest, email } : rest),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      onClose();
    },
  });

  const submit = (v: Values) => {
    // The API cannot remove a saved email yet, so do not pretend it did
    if (guest?.email && !v.email) return setError("email", { message: "An email can be changed but not removed yet" });
    save.mutate(v);
  };

  return (
    <Dialog title={guest ? "Edit guest" : "Add guest"} onClose={onClose}>
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-3">
        {fields.map((f) => (
          <label key={f.name} className="block text-sm text-muted">
            {f.label}
            <input {...register(f.name)} type={f.type} autoComplete="off" className="input mt-1 text-text" />
            {errors[f.name] && <span className="mt-1 block text-bad">{errors[f.name]?.message}</span>}
          </label>
        ))}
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
            {save.isPending ? "Saving" : "Save guest"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
