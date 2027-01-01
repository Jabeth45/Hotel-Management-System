import { CircleAlert, Inbox, LoaderCircle } from "lucide-react";

export function Loading() {
  return (
    <p role="status" className="flex items-center gap-2 py-6 text-sm text-muted">
      <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" aria-hidden /> Loading
    </p>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 py-4 text-sm text-muted">
      <Inbox size={18} aria-hidden /> {text}
    </p>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="alert flex items-center gap-3">
      <CircleAlert size={18} className="shrink-0 text-bad" aria-hidden />
      <span className="mr-auto">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="btn-line">
          Try again
        </button>
      )}
    </div>
  );
}
