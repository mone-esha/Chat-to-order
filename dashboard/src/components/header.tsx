"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { LogoutButton } from "./logout-button";

export function Header() {
  const { data: session, isPending } = useSession();

  return (
    <header className="h-14 bg-white border-b border-gray-200">
      <div className="h-full px-4 md:px-6 flex items-center justify-between">
        <Link href="/orders" className="font-semibold text-gray-900 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Chat-to-Order
        </Link>

        {!isPending && session && (
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500 hidden sm:inline">{session.user.email}</span>
            <LogoutButton />
          </div>
        )}
      </div>
    </header>
  );
}