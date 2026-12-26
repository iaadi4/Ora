import Link from "next/link";

import { cn } from "@/lib/utils";

/** The wordmark: a record dot and the name. */
export function Logo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Ora home"
      className={cn(
        "inline-flex items-center gap-2 rounded-md text-xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4 focus-visible:ring-offset-paper",
        className
      )}
    >
      <span aria-hidden className="size-2.5 rounded-full bg-rec" />
      Ora
    </Link>
  );
}
