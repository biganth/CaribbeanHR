"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const timeOffTabs = [
  { href: "/time-off/policies", label: "Policies" },
  { href: "/time-off/requests", label: "Requests" },
  { href: "/time-off/holidays", label: "Public Holidays" },
  { href: "/time-off/calendar", label: "Calendar" },
];

export default function TimeOffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <nav className="flex border-b">
        {timeOffTabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "border-b-2 px-4 py-2 text-sm font-medium transition-colors hover:text-foreground",
              pathname.startsWith(tab.href)
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
