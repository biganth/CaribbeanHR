"use client";

import { Bar, BarChart, XAxis, YAxis, Line, LineChart } from "recharts";
import { exportToCsv } from "@/lib/export/csv";
import { ExportButton } from "./export-button";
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
  type ChartConfig,
} from "@/components/ui/chart";

const chartConfig: ChartConfig = {
  requestCount: { label: "Requests", color: "hsl(var(--chart-1))" },
  totalDays: { label: "Total Days", color: "hsl(var(--chart-2))" },
};

interface TimeOffReportProps {
  data: {
    year: number;
    byPolicy: { policyName: string; requestCount: number; totalDays: number }[];
    byDepartment: { departmentName: string; requestCount: number; totalDays: number }[];
    monthlyTrend: { month: string; requestCount: number; totalDays: number }[];
    pendingCount: number;
  };
}

export function TimeOffReport({ data }: TimeOffReportProps) {
  const formattedTrend = data.monthlyTrend.map((d) => {
    const [year, month] = d.month.split("-");
    const date = new Date(Number(year), Number(month) - 1);
    return {
      ...d,
      label: date.toLocaleDateString("en-US", { month: "short" }),
    };
  });

  const handleExportCsv = () => {
    exportToCsv(
      data.byPolicy,
      [
        { header: "Policy", accessor: (r) => r.policyName },
        { header: "Requests", accessor: (r) => r.requestCount },
        { header: "Total Days", accessor: (r) => Number(r.totalDays) },
      ],
      `time-off-report-${data.year}.csv`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="flex justify-end">
        <ExportButton onExportCsv={handleExportCsv} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Approved Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.byPolicy.reduce((sum, p) => sum + p.requestCount, 0)}
            </div>
            <p className="text-xs text-muted-foreground">In {data.year}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Days Taken</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.byPolicy.reduce((sum, p) => sum + Number(p.totalDays), 0)}
            </div>
            <p className="text-xs text-muted-foreground">Across all policies</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.pendingCount}</div>
            <p className="text-xs text-muted-foreground">Awaiting approval</p>
          </CardContent>
        </Card>
      </div>

      {/* By policy */}
      <Card>
        <CardHeader>
          <CardTitle>Usage by Policy</CardTitle>
          <CardDescription>Approved requests per leave type</CardDescription>
        </CardHeader>
        <CardContent>
          {data.byPolicy.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <BarChart data={data.byPolicy} layout="vertical" margin={{ left: 0, right: 16 }}>
                <YAxis dataKey="policyName" type="category" tickLine={false} axisLine={false} width={120} tick={{ fontSize: 12 }} />
                <XAxis type="number" hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="requestCount" fill="var(--color-requestCount)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground">No approved requests in {data.year}</p>
          )}
        </CardContent>
      </Card>

      {/* Monthly trend */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Trend</CardTitle>
          <CardDescription>Approved time off requests by month</CardDescription>
        </CardHeader>
        <CardContent>
          {formattedTrend.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <LineChart data={formattedTrend} margin={{ left: 0, right: 16, top: 8 }}>
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={30} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="requestCount" stroke="var(--color-requestCount)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground">No trend data</p>
          )}
        </CardContent>
      </Card>

      {/* By department */}
      {data.byDepartment.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>By Department</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.byDepartment.map((dept) => (
                <div key={dept.departmentName} className="flex items-center justify-between">
                  <span className="text-sm">{dept.departmentName}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{dept.requestCount} requests</Badge>
                    <Badge variant="outline">{Number(dept.totalDays)} days</Badge>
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
