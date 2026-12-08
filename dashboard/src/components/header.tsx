"use client";

import { useSession } from "@/lib/auth-client";
import { LogoutButton } from "./logout-button";
import Link from "next/link";

export function Header() {
  const { data: session, isPending } = useSession();

  return (
    <header className="border-b bg-white">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/orders" className="font-semibold">
          Chat-to-Order
        </Link>

        {!isPending && session && (
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">{session.user.email}</span>
            <LogoutButton />
          </div>
        )}
      </div>
    </header>
  );
}