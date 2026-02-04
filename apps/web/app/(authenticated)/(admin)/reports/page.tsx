import Link from "next/link";
import {
  Users,
  Clock,
  ClipboardCheck,
  TrendingDown,
  FileCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const reports = [
  {
    title: "Headcount Report",
    description:
      "Employee counts by department, location, status, and employment type with filtering.",
    href: "/reports/headcount",
    icon: Users,
  },
  {
    title: "Time Off Usage",
    description:
      "Leave usage by policy type and department, monthly trends, and pending requests.",
    href: "/reports/time-off",
    icon: Clock,
  },
  {
    title: "Onboarding Report",
    description:
      "Session completion rates, average completion time, and breakdown by template.",
    href: "/reports/onboarding",
    icon: ClipboardCheck,
  },
  {
    title: "Employee Turnover",
    description:
      "Terminations vs hires by month, turnover rate, and retention metrics.",
    href: "/reports/turnover",
    icon: TrendingDown,
  },
  {
    title: "Document Compliance",
    description:
      "Expiring and expired documents, pending signatures, and document status breakdown.",
    href: "/reports/documents",
    icon: FileCheck,
  },
];

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Reports</h2>
        <p className="text-muted-foreground">
          HR analytics and workforce reports
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reports.map((report) => (
          <Link key={report.href} href={report.href}>
            <Card className="h-full transition-colors hover:bg-muted/50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <report.icon className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{report.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>{report.description}</CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
