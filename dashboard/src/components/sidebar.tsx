"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/auth-client";

const links = [
  { href: "/board", label: "Board" },
  { href: "/orders", label: "Orders" },
  { href: "/inventory", label: "Inventory" },
  
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();

  if (isPending || !session || pathname === "/login") return null;

  return (
    <aside className="w-56 shrink-0 bg-white border-r border-gray-200 hidden md:block">
      <nav className="p-3 space-y-1">
        {links.map((l) => {
          const active = pathname === l.href || pathname.startsWith(l.href + "/");
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? "bg-gray-900 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span aria-hidden>{}</span>
              {l.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}