import { getCalendar } from "@/features/time-off/actions/get-calendar";
import { CalendarView } from "@/features/time-off/components/calendar-view";

interface CalendarPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function CalendarPage({
  searchParams,
}: CalendarPageProps) {
  const params = await searchParams;

  const now = new Date();
  const year = Number(parseParam(params.year)) || now.getFullYear();
  const month = Number(parseParam(params.month)) ?? now.getMonth();

  // Default to current month range
  const startDate =
    parseParam(params.startDate) ??
    `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const endDate =
    parseParam(params.endDate) ??
    `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const result = await getCalendar({ startDate, endDate });

  const data = result.success ? (result.data ?? []) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Team Calendar</h1>
        <p className="text-muted-foreground">
          See who&apos;s out and plan around team availability
        </p>
      </div>

      {!result.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load calendar: {result.error}
        </div>
      )}

      <CalendarView data={data} initialYear={year} initialMonth={month} />
    </div>
  );
}
