import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-10 max-w-6xl px-5 pb-10 sm:px-8 print:hidden">
      <div className="flex flex-col items-center justify-between gap-5 border-t border-line pt-8 sm:flex-row">
        <Link href="/" className="flex items-center gap-2">
          <LogoMark className="size-7" />
          <span className="font-display text-lg font-semibold">Cognihire</span>
        </Link>
        <p className="text-[13px] text-subtle">Made for students and job seekers · © {new Date().getFullYear()}</p>
        <nav className="flex gap-6 text-[13.5px] text-muted-foreground">
          <Link href="/how-it-works" className="hover:text-foreground">How it works</Link>
          <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
        </nav>
      </div>
    </footer>
  );
}
