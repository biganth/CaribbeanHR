import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getHeadcountReport, getFilterOptions } from "@/features/reports/actions/report-queries";
import { HeadcountReport } from "@/features/reports/components/headcount-report";

export default async function HeadcountReportPage() {
  const [reportResult, filtersResult] = await Promise.all([
    getHeadcountReport({}),
    getFilterOptions({}),
  ]);

  const report = reportResult.success ? reportResult.data : { total: 0, byDepartment: [], byStatus: [], byType: [], byLocation: [] };
  const filters = filtersResult.success ? filtersResult.data : { departments: [], locations: [], divisions: [] };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/reports">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Headcount Report</h2>
          <p className="text-muted-foreground">Employee distribution across your organization</p>
        </div>
      </div>

      <HeadcountReport data={report} filters={filters} />
    </div>
  );
}
