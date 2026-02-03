"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CalendarEntry {
  id: string;
  employeeId: string;
  date: string;
  dayPortion: string;
  isPublicHoliday: boolean;
  employeeFirstName: string | null;
  employeeLastName: string | null;
  policyName: string | null;
  policyColorHex: string | null;
}

interface CalendarDay {
  date: string;
  entries: CalendarEntry[];
}

interface CalendarViewProps {
  data: CalendarDay[];
  initialYear: number;
  initialMonth: number;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarView({
  data,
  initialYear,
  initialMonth,
}: CalendarViewProps) {
  const router = useRouter();
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);

  // Build a lookup map: date string -> entries
  const entriesByDate = new Map<string, CalendarEntry[]>();
  for (const day of data) {
    entriesByDate.set(day.date, day.entries);
  }

  const navigateMonth = useCallback(
    (direction: -1 | 1) => {
      let newMonth = month + direction;
      let newYear = year;
      if (newMonth < 0) {
        newMonth = 11;
        newYear--;
      } else if (newMonth > 11) {
        newMonth = 0;
        newYear++;
      }
      setMonth(newMonth);
      setYear(newYear);

      // Build date range for the new month
      const startDate = `${newYear}-${String(newMonth + 1).padStart(2, "0")}-01`;
      const lastDay = new Date(newYear, newMonth + 1, 0).getDate();
      const endDate = `${newYear}-${String(newMonth + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      router.push(
        `/time-off/calendar?year=${newYear}&month=${newMonth}&startDate=${startDate}&endDate=${endDate}`,
      );
    },
    [year, month, router],
  );

  const goToToday = useCallback(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    setYear(y);
    setMonth(m);
    const startDate = `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const lastDay = new Date(y, m + 1, 0).getDate();
    const endDate = `${y}-${String(m + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    router.push(
      `/time-off/calendar?year=${y}&month=${m}&startDate=${startDate}&endDate=${endDate}`,
    );
  }, [router]);

  // Generate calendar grid
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(d);
  }

  return (
    <div className="space-y-4">
      {/* Month navigation */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {MONTH_NAMES[month]} {year}
        </h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => navigateMonth(-1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => navigateMonth(1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Calendar grid */}
      <div className="rounded-md border">
        <div className="grid grid-cols-7">
          {DAY_NAMES.map((day) => (
            <div
              key={day}
              className="border-b px-2 py-1.5 text-center text-xs font-medium text-muted-foreground"
            >
              {day}
            </div>
          ))}
          {cells.map((day, idx) => {
            if (day === null) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[100px] border-b border-r bg-muted/30 p-1"
                />
              );
            }

            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const entries = entriesByDate.get(dateStr) ?? [];
            const isToday = dateStr === todayStr;
            const isWeekend = (firstDayOfMonth + day - 1) % 7 === 0 || (firstDayOfMonth + day - 1) % 7 === 6;

            return (
              <div
                key={dateStr}
                className={`min-h-[100px] border-b border-r p-1 ${
                  isWeekend ? "bg-muted/20" : ""
                }`}
              >
                <div
                  className={`mb-1 text-xs font-medium ${
                    isToday
                      ? "inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {day}
                </div>
                <div className="space-y-0.5">
                  {entries.slice(0, 3).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center gap-1 rounded px-1 py-0.5 text-[10px] leading-tight"
                      style={{
                        backgroundColor: `${entry.policyColorHex ?? "#3B82F6"}20`,
                        borderLeft: `2px solid ${entry.policyColorHex ?? "#3B82F6"}`,
                      }}
                    >
                      <span className="truncate">
                        {entry.employeeFirstName} {entry.employeeLastName?.[0]}.
                      </span>
                      {entry.dayPortion !== "full" && (
                        <Badge
                          variant="outline"
                          className="h-3 px-0.5 text-[8px]"
                        >
                          {entry.dayPortion === "first_half" ? "AM" : "PM"}
                        </Badge>
                      )}
                    </div>
                  ))}
                  {entries.length > 3 && (
                    <div className="text-[10px] text-muted-foreground px-1">
                      +{entries.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
