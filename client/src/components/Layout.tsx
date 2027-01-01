import { Hotel, LayoutDashboard, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import type { User } from "../lib/api";

type Props = { user: User; onSignOut: () => void; children: ReactNode };

export default function Layout({ user, onSignOut, children }: Props) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-16 flex-col items-center gap-2 border-r border-line py-5">
        <Hotel className="mb-6 text-accent" size={26} aria-hidden />
        <span className="rounded-xl bg-card p-3 text-accent" title="Dashboard">
          <LayoutDashboard size={20} aria-label="Dashboard" />
        </span>
        <button
          onClick={onSignOut}
          title="Sign out"
          aria-label="Sign out"
          className="mt-auto cursor-pointer rounded-xl p-3 text-muted hover:bg-card hover:text-text"
        >
          <LogOut size={20} />
        </button>
      </aside>
      <main className="min-w-0 flex-1 p-6 lg:p-8">
        <header className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-xl font-semibold">
            {user.role === "ADMIN" ? "Admin dashboard" : "Front desk"}
          </h1>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </header>
        {children}
      </main>
    </div>
  );
}
