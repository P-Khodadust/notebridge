"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Shows what connected apps changed while the user was in another tab, such as a chat with Claude. */
export function RefreshOnFocus() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [router]);

  return null;
}
