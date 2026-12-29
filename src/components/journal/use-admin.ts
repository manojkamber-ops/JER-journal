"use client";

import { useEffect, useState } from "react";
import { useSession } from "./session";

/** True when the signed-in account may use the admin portal (#/admin). */
export function useIsAdmin() {
  const { user } = useSession();
  // The answer is remembered per account, so signing out or switching accounts never shows a stale "admin"
  const [result, setResult] = useState<{ userId: string; admin: boolean } | null>(null);
  useEffect(() => {
    if (!user) return;
    let live = true;
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((m: { admin?: boolean }) => live && setResult({ userId: user.id, admin: !!m.admin }))
      .catch(() => live && setResult({ userId: user.id, admin: false }));
    return () => {
      live = false;
    };
  }, [user]);
  return !!user && result?.userId === user.id && result.admin;
}
