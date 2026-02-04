import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTurnoverReport } from "@/features/reports/actions/report-queries";
import { TurnoverReport } from "@/features/reports/components/turnover-report";

export default async function TurnoverReportPage() {
  const result = await getTurnoverReport({ year: new Date().getFullYear() });

  const report = result.success
    ? result.data
    : { year: new Date().getFullYear(), terminations: [], hires: [], terminationCount: 0, hireCount: 0, currentHeadcount: 0, turnoverRate: 0 };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/reports">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Employee Turnover</h2>
          <p className="text-muted-foreground">Retention and turnover metrics for {report.year}</p>
        </div>
      </div>

      <TurnoverReport data={report} />
    </div>
  );
}
