const looks = {
  AVAILABLE: ["Available", "text-ok"],
  OCCUPIED: ["Occupied", "text-link"],
  CLEANING: ["Cleaning", "text-warn"],
  MAINTENANCE: ["Maintenance", "text-bad"],
  CONFIRMED: ["Booked", "text-link"],
  CHECKED_IN: ["Staying", "text-ok"],
  CHECKED_OUT: ["Left", "text-muted"],
  CANCELLED: ["Cancelled", "text-bad"],
} as const;

export default function StatusBadge({ status }: { status: keyof typeof looks }) {
  const [label, tone] = looks[status];
  return <span className={`tag ${tone}`}>{label}</span>;
}
