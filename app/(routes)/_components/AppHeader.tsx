"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const MENU = [
  { name: "Dashboard", path: "/dashboard" },
  { name: "How it works", path: "/how-it-works" },
  { name: "Pricing", path: "/pricing" },
];

function NavPills({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={cn("flex items-center gap-1", className)}>
      {MENU.map((m) => {
        const active = pathname === m.path || (m.path === "/dashboard" && pathname.startsWith("/interview"));
        return (
          <Link
            key={m.path}
            href={m.path}
            className={cn(
              "rounded-full px-4 py-2 text-[14px] whitespace-nowrap transition",
              active ? "bg-primary font-semibold text-primary-foreground" : "text-foreground/75 hover:bg-accent hover:text-foreground"
            )}
          >
            {m.name}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppHeader() {
  return (
    <header className="border-b border-line print:hidden">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo href="/dashboard" />
        <NavPills className="hidden md:flex" />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <UserButton />
        </div>
      </div>
      <div className="-mt-2 overflow-x-auto px-4 pb-3 md:hidden">
        <NavPills />
      </div>
    </header>
  );
}
