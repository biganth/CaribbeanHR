"use client";

import { Pie, PieChart, Cell } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

const STATUS_LABELS: Record<string, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
  on_hold: "On Hold",
};

const PIE_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

interface OnboardingReportProps {
  data: {
    byStatus: { status: string; count: number }[];
    byTemplate: { templateName: string; sessionCount: number; completedCount: number }[];
    avgCompletionDays: number;
  };
}

export function OnboardingReport({ data }: OnboardingReportProps) {
  const totalSessions = data.byStatus.reduce((sum, s) => sum + s.count, 0);
  const completedSessions = data.byStatus.find((s) => s.status === "completed")?.count ?? 0;
  const completionRate = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  const statusConfig = data.byStatus.reduce(
    (acc, item, i) => {
      acc[item.status] = {
        label: STATUS_LABELS[item.status] ?? item.status,
        color: PIE_COLORS[i % PIE_COLORS.length],
      };
      return acc;
    },
    {} as ChartConfig,
  );

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSessions}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completionRate}%</div>
            <p className="text-xs text-muted-foreground">
              {completedSessions} of {totalSessions} completed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg. Completion Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.avgCompletionDays}</div>
            <p className="text-xs text-muted-foreground">Days</p>
          </CardContent>
        </Card>
      </div>

      {/* Status breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Sessions by Status</CardTitle>
        </CardHeader>
        <CardContent>
          {data.byStatus.length > 0 ? (
            <ChartContainer config={statusConfig} className="h-[250px] w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent nameKey="status" />} />
                <Pie data={data.byStatus} dataKey="count" nameKey="status" innerRadius={40} outerRadius={70} paddingAngle={2}>
                  {data.byStatus.map((entry, i) => (
                    <Cell key={entry.status} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <ChartLegend content={<ChartLegendContent nameKey="status" />} />
              </PieChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground">No sessions</p>
          )}
        </CardContent>
      </Card>

      {/* By template */}
      {data.byTemplate.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>By Template</CardTitle>
            <CardDescription>Session counts per onboarding template</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.byTemplate.map((tpl) => (
                <div key={tpl.templateName} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{tpl.templateName}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{tpl.sessionCount} sessions</Badge>
                    <Badge variant="outline">{tpl.completedCount} completed</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
