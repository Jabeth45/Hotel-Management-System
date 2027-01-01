import { Hotel } from "lucide-react";

export default function SignIn() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-card p-8 text-center">
        <Hotel className="mx-auto mb-4 text-accent" size={36} aria-hidden />
        <h1 className="text-xl font-semibold">Hotel Management</h1>
        <p className="mt-1 mb-8 text-sm text-muted">For invited staff only</p>
        <a
          href="/api/auth/google"
          className="block rounded-xl bg-accent py-3 font-medium text-white hover:brightness-110"
        >
          Sign in with Google
        </a>
      </div>
    </main>
  );
}
