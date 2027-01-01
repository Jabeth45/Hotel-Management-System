import { useEffect, useRef } from "react";

type Props = { title: string; action: string; onConfirm: () => void; onClose: () => void };

export default function ConfirmDialog({ title, action, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} onClose={onClose}>
      <h2 className="mb-5 font-semibold">{title}</h2>
      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="btn-line">
          Keep as is
        </button>
        <button
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="btn"
        >
          {action}
        </button>
      </div>
    </dialog>
  );
}
