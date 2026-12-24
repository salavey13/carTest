"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { FranchizeEventBooking } from "../components/FranchizeEventBooking";

/**
 * Bike City event modal (PR #1430). Extracted from the inline block in
 * Item.tsx so it can carry the a11y basics the big ItemModal gives regular
 * items without touching that component's hook order: Escape closes, body
 * scroll locks, focus moves to the close button on open.
 */
export function FranchizeEventModal({
  item,
  onClose,
}: {
  item: { id: string; title: string; description?: string | null };
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={item.title} className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-2 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-orange-500/30 bg-zinc-950 p-5 text-white">
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Закрыть" className="float-right rounded-full border p-2">
          <X size={20} />
        </button>
        <h2 className="pr-12 text-2xl font-bold">{item.title}</h2>
        {item.description && <p className="my-4 text-zinc-300">{item.description}</p>}
        <FranchizeEventBooking carId={item.id} />
      </div>
    </div>
  );
}
