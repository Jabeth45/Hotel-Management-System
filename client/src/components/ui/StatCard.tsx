import type { LucideIcon } from "lucide-react";

type Props = { label: string; value: number; Icon: LucideIcon; tone: string };

export default function StatCard({ label, value, Icon, tone }: Props) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-muted">{label}</p>
        <span className={`tag !p-2 ${tone}`}>
          <Icon size={16} aria-hidden />
        </span>
      </div>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
