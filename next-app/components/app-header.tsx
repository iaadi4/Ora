"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut } from "lucide-react";

import { Logo } from "@/components/logo";
import { Menu, MenuItem } from "@/components/ui/menu";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const links = [
  { href: "/home", label: "Home" },
  { href: "/journal", label: "Journals" },
];

export function AppHeader({ name, email }: { name: string; email: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async () => {
    try {
      await authClient.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-5 sm:gap-8">
        <Logo href="/home" />
        <nav aria-label="Main" className="flex items-center gap-1">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-control px-3 py-2 text-sm outline-none hover:bg-wash focus-visible:ring-2 focus-visible:ring-ink",
                  active ? "font-semibold text-ink" : "text-ink-soft"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <Menu
          label="Account"
          className="ml-auto"
          triggerClassName="h-10 px-2"
          trigger={
            <>
              <span
                aria-hidden
                className="inline-flex size-7 items-center justify-center rounded-full bg-ink text-xs font-semibold uppercase text-sheet"
              >
                {name.trim().charAt(0) || "?"}
              </span>
              <span className="hidden max-w-40 truncate sm:inline">{name}</span>
              <ChevronDown className="size-4 text-ink-soft" />
            </>
          }
        >
          <p className="max-w-60 truncate px-3 py-2 text-[13px] text-ink-soft">
            {email}
          </p>
          <MenuItem onSelect={signOut} icon={<LogOut />}>
            Sign out
          </MenuItem>
        </Menu>
      </div>
    </header>
  );
}
