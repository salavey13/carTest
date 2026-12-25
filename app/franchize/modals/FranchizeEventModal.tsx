"use client";
import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { FranchizeEventBooking } from "../components/FranchizeEventBooking";

type EventModalItem = { id: string; title: string; description?: string | null };

export function FranchizeEventModal({
  item,
  onClose,
}: {
  item: EventModalItem;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("hidden") && element.getAttribute("aria-hidden") !== "true");
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-2 sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[var(--franchize-border-soft,#24262e)] bg-[var(--franchize-bg-card,#111217)] p-5 text-[var(--franchize-text-primary,#f2f2f3)]"
      >
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Закрыть" className="float-right rounded-full border border-[var(--franchize-border-soft,#52525b)] p-2 text-[var(--franchize-text-primary,#f2f2f3)]">
          <X size={20} />
        </button>
        <h2 id={titleId} className="pr-12 text-2xl font-bold">{item.title}</h2>
        {item.description && <p className="my-4 text-[var(--franchize-text-secondary,#a7abb4)]">{item.description}</p>}
        <FranchizeEventBooking carId={item.id} />
      </div>
    </div>
  );
}
