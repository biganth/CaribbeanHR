import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTimeOffReport } from "@/features/reports/actions/report-queries";
import { TimeOffReport } from "@/features/reports/components/time-off-report";

export default async function TimeOffReportPage() {
  const result = await getTimeOffReport({ year: new Date().getFullYear() });

  const report = result.success
    ? result.data
    : { year: new Date().getFullYear(), byPolicy: [], byDepartment: [], monthlyTrend: [], pendingCount: 0 };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/reports">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Time Off Report</h2>
          <p className="text-muted-foreground">Leave usage analysis for {report.year}</p>
        </div>
      </div>

      <TimeOffReport data={report} />
    </div>
  );
}
