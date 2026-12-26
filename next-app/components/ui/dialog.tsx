"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  /** Set to false while something is saving, so it can't be dismissed mid-way. */
  dismissible?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * A modal built on the native <dialog>, which handles focus trapping,
 * Escape and screen-reader semantics. Children mount only while open, so
 * any form state inside starts fresh each time.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  dismissible = true,
  className,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (!dismissible) event.preventDefault();
      }}
      onClick={(event) => {
        // The dialog element itself is only hit when the backdrop is clicked.
        if (dismissible && event.target === ref.current) onClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-md rounded-sheet bg-sheet p-0 text-ink shadow-pop",
        className
      )}
    >
      {open && (
        <div className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-xl font-semibold tracking-tight">
                {title}
              </h2>
              {description && (
                <p className="mt-1 text-sm text-ink-soft">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={!dismissible}
              aria-label="Close"
              className="-mr-2 -mt-1 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-control text-ink-soft outline-none hover:bg-wash hover:text-ink focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-40"
            >
              <X className="size-4" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Inline error for use inside a dialog (toasts sit behind the backdrop). */
export function DialogError({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm text-rec">
      {children}
    </p>
  );
}
