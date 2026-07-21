"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Nav } from "@/components/nav";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const edition = pathname.startsWith("/modifier");

  return (
    <div className={edition ? "min-h-full" : "min-h-full pb-[90px]"}>
      <div className="mx-auto max-w-[460px] px-4 pb-0 pt-6">
        <header className="mb-[18px] flex items-center justify-between">
          <span className="font-display text-[21px] font-bold uppercase tracking-[0.12em]">
            Système
          </span>
          <Link
            href={edition ? "/" : "/modifier"}
            className={
              edition
                ? "rounded-lg border border-white/[0.08] bg-[#EEF3F8] px-[13px] py-1.5 text-xs font-semibold text-[#0A0E14]"
                : "rounded-lg border border-white/[0.08] bg-white/[0.06] px-[13px] py-1.5 text-xs font-semibold text-[#8A97A8]"
            }
          >
            {edition ? "Terminé" : "Modifier"}
          </Link>
        </header>
        {children}
      </div>
      {!edition && <Nav />}
    </div>
  );
}
