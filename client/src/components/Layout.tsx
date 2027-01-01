import { BedDouble, Bell, Hotel, LayoutDashboard, LogOut, Moon, Search, Sun } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { api, type Summary, type User } from "../lib/api";

export type Page = "dashboard" | "rooms";

type Props = {
  user: User;
  page: Page;
  onSearch: (roomNumber: string) => void;
  onSignOut: () => void;
  children: ReactNode;
};

const links = [
  { page: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { page: "rooms", label: "Rooms", Icon: BedDouble },
] as const;

function savedTheme() {
  try {
    return localStorage.getItem("theme") ?? "dark";
  } catch {
    return "dark";
  }
}

export default function Layout({ user, page, onSearch, onSignOut, children }: Props) {
  const [theme, setTheme] = useState(savedTheme);
  const [query, setQuery] = useState("");
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* private window */
    }
  }, [theme]);

  useEffect(() => {
    api<Summary>("/dashboard")
      .then((s) => setWaiting(s.arrivals.length + s.departures.length))
      .catch(() => setWaiting(0));
  }, [page]);

  const search = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim()) onSearch(query.trim());
  };

  const icon = "cursor-pointer rounded-xl p-3 text-muted hover:bg-soft hover:text-text";

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-16 shrink-0 flex-col items-center gap-2 border-r border-line py-5">
        <Hotel className="mb-6 text-accent" size={28} aria-hidden />
        {links.map(({ page: target, label, Icon }) => (
          <a
            key={target}
            href={`#${target}`}
            title={label}
            aria-label={label}
            aria-current={page === target ? "page" : undefined}
            className={`${icon} ${page === target ? "bg-soft !text-accent" : ""}`}
          >
            <Icon size={20} />
          </a>
        ))}
        <button onClick={onSignOut} title="Sign out" aria-label="Sign out" className={`${icon} mt-auto`}>
          <LogOut size={20} />
        </button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b border-line px-6 py-3">
          <form onSubmit={search} className="relative w-full max-w-xs">
            <Search size={16} className="absolute top-2.5 left-3 text-muted" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a room number"
              aria-label="Search a room number"
              className="input pl-9"
            />
          </form>
          <a href="#dashboard" className={`${icon} relative ml-auto`} aria-label={`${waiting} tasks today`}>
            <Bell size={18} />
            {waiting > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-accent" />}
          </a>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Change theme"
            className={icon}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <span
            title={`${user.email} (${user.role.toLowerCase()})`}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-semibold text-white uppercase"
          >
            {user.email[0]}
          </span>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
