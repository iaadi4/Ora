"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface MenuProps {
  /** Accessible name for the button that opens the menu. */
  label: string;
  trigger: React.ReactNode;
  triggerClassName?: string;
  className?: string;
  children: React.ReactNode;
}

export function Menu({
  label,
  trigger,
  triggerClassName,
  className,
  children,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-2 rounded-control text-sm outline-none hover:bg-wash focus-visible:ring-2 focus-visible:ring-ink",
          triggerClassName
        )}
      >
        {trigger}
      </button>
      {open && (
        <div
          role="menu"
          onClick={() => setOpen(false)}
          className="absolute right-0 top-full z-30 mt-1 min-w-44 rounded-control bg-sheet p-1 shadow-pop"
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  onSelect,
  destructive,
  icon,
  children,
}: {
  onSelect: () => void;
  destructive?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onSelect}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm outline-none hover:bg-wash focus-visible:bg-wash [&_svg]:size-4",
        destructive ? "text-rec" : "text-ink"
      )}
    >
      {icon}
      {children}
    </button>
  );
}
