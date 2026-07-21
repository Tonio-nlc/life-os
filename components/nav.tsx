"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const onglets = [
  { href: "/", label: "Aujourd'hui" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/soir", label: "Ce soir" },
  { href: "/revue", label: "Revue" },
] as const;

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-white/[0.07] bg-[rgba(10,14,20,0.92)] px-3 pb-[max(1.375rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-[460px] gap-1.5">
        {onglets.map((t) => {
          const actif =
            t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex-1 rounded-[10px] px-1 py-2.5 text-center text-[12.5px] font-semibold transition-colors duration-200 ${
                actif ? "bg-white/[0.07] text-[#EEF3F8]" : "text-[#5A6675]"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
