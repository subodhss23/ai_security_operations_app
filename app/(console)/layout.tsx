"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Shell } from "@/components/shell";
import { Toasts } from "@/components/toasts";
import { useVantage } from "@/lib/store";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { state, hydrated } = useVantage();

  useEffect(() => {
    if (hydrated && !state.analyst) router.replace("/login");
  }, [state.analyst, hydrated, router]);

  if (!state.analyst) return null;
  return <Shell><>{children}<Toasts /></></Shell>;
}
