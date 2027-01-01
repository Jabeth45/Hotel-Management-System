import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { type RoomDetails, today } from "../../lib/api";

const iso = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);

export default function Calendar({ bookings }: { bookings: RoomDetails["bookings"] }) {
  const [now] = useState(() => today());
  const [shown, setShown] = useState({ year: Number(now.slice(0, 4)), month: Number(now.slice(5, 7)) - 1 });
  const first = new Date(Date.UTC(shown.year, shown.month, 1));
  const days = new Date(Date.UTC(shown.year, shown.month + 1, 0)).getUTCDate();

  const move = (step: number) => {
    const next = new Date(Date.UTC(shown.year, shown.month + step, 1));
    setShown({ year: next.getUTCFullYear(), month: next.getUTCMonth() });
  };

  // A night is booked from check-in up to, not including, check-out
  const style = (date: string) => {
    const stay = bookings.find((b) => date >= b.checkIn.slice(0, 10) && date < b.checkOut.slice(0, 10));
    if (stay) return stay.checkIn.slice(0, 10) === date ? "bg-accent text-white" : "bg-accent/20 text-accent";
    return date === now ? "ring-1 ring-accent" : "";
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <button onClick={() => move(-1)} aria-label="Previous month" className="cursor-pointer p-1">
          <ChevronLeft size={16} />
        </button>
        <span>{first.toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" })}</span>
        <button onClick={() => move(1)} aria-label="Next month" className="cursor-pointer p-1">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span key={d} className="py-1 text-muted">
            {d}
          </span>
        ))}
        {Array.from({ length: first.getUTCDay() }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span key={i} className={`mx-auto grid size-7 place-items-center rounded-full ${style(iso(shown.year, shown.month, i + 1))}`}>
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}
