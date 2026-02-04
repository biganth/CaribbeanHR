import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getOnboardingReport } from "@/features/reports/actions/report-queries";
import { OnboardingReport } from "@/features/reports/components/onboarding-report";

export default async function OnboardingReportPage() {
  const result = await getOnboardingReport({});

  const report = result.success
    ? result.data
    : { byStatus: [], byTemplate: [], avgCompletionDays: 0 };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/reports">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Onboarding Report</h2>
          <p className="text-muted-foreground">Session completion rates and metrics</p>
        </div>
      </div>

      <OnboardingReport data={report} />
    </div>
  );
}
