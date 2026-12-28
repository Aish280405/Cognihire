"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { useConvexAuth, useQuery } from "convex/react";
import { Coins } from "lucide-react";
import { api } from "@/convex/_generated/api";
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

function CreditsChip() {
  const { isAuthenticated } = useConvexAuth();
  const wallet = useQuery(api.billing.getMyWallet, isAuthenticated ? {} : "skip");
  return (
    <Link
      href="/billing"
      aria-label="Credits and billing"
      className="flex h-10 items-center gap-1.5 rounded-full border border-coral-soft bg-coral-soft px-3.5 text-[13.5px] font-semibold text-coral-ink transition hover:scale-105"
    >
      <Coins className="size-4" />
      {wallet ? wallet.credits : "–"}
      <span className="hidden font-normal sm:inline">{wallet?.credits === 1 ? "credit" : "credits"}</span>
    </Link>
  );
}

export default function AppHeader() {
  return (
    <header className="border-b border-line print:hidden">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo href="/dashboard" />
        <NavPills className="hidden md:flex" />
        <div className="flex items-center gap-3">
          <CreditsChip />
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
