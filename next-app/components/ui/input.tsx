import * as React from "react";

import { cn } from "@/lib/utils";

export const fieldClassName =
  "w-full min-w-0 rounded-control border border-line-strong bg-sheet px-3 text-base text-ink outline-none transition-shadow placeholder:text-ink-soft/70 focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/25 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-rec aria-invalid:ring-rec/20";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClassName, "h-11", className)}
      {...props}
    />
  );
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldClassName, "min-h-28 resize-y py-2.5", className)}
      {...props}
    />
  );
}

export { Input, Textarea };
