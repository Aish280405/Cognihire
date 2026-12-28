"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import type { PaidPlanId } from "@/lib/plans";

/** Starts a Dodo checkout for a credit pack. Signed-out visitors go to sign-in first. */
export function BuyButton({ planId, label, highlight }: { planId: PaidPlanId; label: string; highlight?: boolean }) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buy = async () => {
    if (!isSignedIn) {
      router.push(`/sign-in?redirect_url=${encodeURIComponent("/pricing")}`);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "We couldn’t start checkout. Please try again.");
      window.location.href = data.url;
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
    }
  };

  return (
    <div>
      <Button className="w-full" variant={highlight ? "sky" : "default"} onClick={buy} disabled={loading}>
        {loading ? "Opening checkout…" : label}
      </Button>
      {error && <p className="mt-2 text-center text-[12.5px] text-coral-ink">{error}</p>}
    </div>
  );
}
