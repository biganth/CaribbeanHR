import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDocumentComplianceReport } from "@/features/reports/actions/report-queries";
import { DocumentComplianceReport } from "@/features/reports/components/document-compliance-report";

export default async function DocumentComplianceReportPage() {
  const result = await getDocumentComplianceReport({});

  const report = result.success
    ? result.data
    : { expiringCount: 0, expiredCount: 0, pendingSignatures: 0, totalDocuments: 0, byStatus: [] };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/reports">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Document Compliance</h2>
          <p className="text-muted-foreground">Document expiration, signatures, and status overview</p>
        </div>
      </div>

      <DocumentComplianceReport data={report} />
    </div>
  );
}
