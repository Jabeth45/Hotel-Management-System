import { BedDouble, Bell, CalendarDays, Contact, Hotel, LayoutDashboard, LogOut, Menu, Moon, Search, Sun, UsersRound, X } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import type { User } from "../lib/api";
import { useDashboard } from "../lib/queries";
import { applyTheme, savedTheme } from "../lib/theme";

const links = [
  { to: "/", label: "Overview", Icon: LayoutDashboard },
  { to: "/bookings", label: "Bookings", Icon: CalendarDays },
  { to: "/rooms", label: "Rooms", Icon: BedDouble },
  { to: "/guests", label: "Guests", Icon: Contact },
  { to: "/staff", label: "Staff", Icon: UsersRound, adminOnly: true },
];

type Props = { user: User; onSignOut: () => void; children: ReactNode };

export default function Layout({ user, onSignOut, children }: Props) {
  const [theme, setTheme] = useState(savedTheme);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data } = useDashboard();
  const waiting = data ? data.arrivals.length + data.departures.length : 0;

  useEffect(() => applyTheme(theme), [theme]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  const search = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim()) navigate(`/rooms?room=${encodeURIComponent(query.trim())}`);
  };

  const icon = "cursor-pointer rounded-lg p-2 text-muted hover:bg-soft hover:text-text";
  const item = "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm";

  return (
    <div className="min-h-screen lg:flex">
      {open && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-56 flex-col border-r border-line bg-side p-3 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-52 lg:shrink-0 ${open ? "flex" : "hidden"}`}
      >
        <div className="mb-5 flex items-center gap-2 px-3 py-1 text-lg font-bold text-link">
          <Hotel size={22} aria-hidden /> <span className="mr-auto">Hotel</span>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className={`${icon} lg:hidden`}>
            <X size={18} />
          </button>
        </div>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {links
            .filter((l) => !l.adminOnly || user.role === "ADMIN")
            .map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `${item} ${isActive ? "bg-accent/10 font-semibold text-link" : "text-muted hover:bg-soft hover:text-text"}`
                }
              >
                <Icon size={18} aria-hidden /> {label}
              </NavLink>
            ))}
        </nav>
        <button onClick={onSignOut} className={`${item} mt-auto text-muted hover:bg-soft hover:text-text`}>
          <LogOut size={18} aria-hidden /> Sign out
        </button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-side px-4 py-3 lg:px-6">
          <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className={`${icon} lg:hidden`}>
            <Menu size={20} />
          </button>
          <form onSubmit={search} className="relative w-full max-w-sm">
            <Search size={16} className="absolute top-2.5 left-3 text-muted" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a room"
              aria-label="Find a room by number"
              className="input !bg-soft pl-9"
            />
          </form>
          <Link to="/" className={`${icon} relative ml-auto`} aria-label={`${waiting} tasks today`}>
            <Bell size={18} />
            {waiting > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-bad" />}
          </Link>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Change theme"
            title="Change theme"
            className={icon}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-semibold text-white uppercase">
            {user.email[0]}
          </span>
          <span className="hidden text-sm leading-tight md:block">
            <span className="block font-medium">{user.email.split("@")[0]}</span>
            <span className="block text-muted">{user.role === "ADMIN" ? "Admin" : "Receptionist"}</span>
          </span>
        </header>
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
