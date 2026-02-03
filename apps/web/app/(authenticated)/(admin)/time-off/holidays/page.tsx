import { listHolidays } from "@/features/time-off/actions/list-holidays";
import { HolidaysView } from "@/features/time-off/components/holidays-view";

interface HolidaysPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function HolidaysPage({
  searchParams,
}: HolidaysPageProps) {
  const params = await searchParams;

  const currentYear = new Date().getFullYear();
  const year = Number(parseParam(params.year)) || currentYear;

  const result = await listHolidays({ year });

  const listData = result.success ? (result.data?.data ?? []) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Public Holidays</h1>
        <p className="text-muted-foreground">
          Manage Barbados public holidays and observed dates
        </p>
      </div>

      {!result.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load holidays: {result.error}
        </div>
      )}

      <HolidaysView listData={listData} currentYear={currentYear} />
    </div>
  );
}
