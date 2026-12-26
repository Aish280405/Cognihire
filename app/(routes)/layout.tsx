import type { ReactNode } from "react";
import AppHeader from "./_components/AppHeader";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-clip">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-5 pt-8 pb-20 sm:px-8 sm:pt-10">{children}</main>
    </div>
  );
}
