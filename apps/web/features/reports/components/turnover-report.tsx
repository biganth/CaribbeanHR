"use client";

import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { exportToCsv } from "@/lib/export/csv";
import { ExportButton } from "./export-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

const chartConfig: ChartConfig = {
  hires: { label: "Hires", color: "hsl(var(--chart-1))" },
  terminations: { label: "Terminations", color: "hsl(var(--chart-3))" },
};

interface TurnoverReportProps {
  data: {
    year: number;
    terminations: { month: string; count: number }[];
    hires: { month: string; count: number }[];
    terminationCount: number;
    hireCount: number;
    currentHeadcount: number;
    turnoverRate: number;
  };
}

export function TurnoverReport({ data }: TurnoverReportProps) {
  // Merge hires and terminations into a single dataset for the chart
  const allMonths = new Set<string>();
  data.hires.forEach((h) => allMonths.add(h.month));
  data.terminations.forEach((t) => allMonths.add(t.month));

  const hiresMap = new Map(data.hires.map((h) => [h.month, h.count]));
  const termMap = new Map(data.terminations.map((t) => [t.month, t.count]));

  const chartData = Array.from(allMonths)
    .sort()
    .map((month) => {
      const [year, m] = month.split("-");
      const date = new Date(Number(year), Number(m) - 1);
      return {
        month,
        label: date.toLocaleDateString("en-US", { month: "short" }),
        hires: hiresMap.get(month) ?? 0,
        terminations: termMap.get(month) ?? 0,
      };
    });

  const handleExportCsv = () => {
    exportToCsv(
      chartData,
      [
        { header: "Month", accessor: (r) => r.month },
        { header: "Hires", accessor: (r) => r.hires },
        { header: "Terminations", accessor: (r) => r.terminations },
      ],
      `turnover-report-${data.year}.csv`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="flex justify-end">
        <ExportButton onExportCsv={handleExportCsv} />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Hires</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.hireCount}</div>
            <p className="text-xs text-muted-foreground">In {data.year}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Terminations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.terminationCount}</div>
            <p className="text-xs text-muted-foreground">In {data.year}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Turnover Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.turnoverRate}%</div>
            <p className="text-xs text-muted-foreground">Annualized</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Current Headcount</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.currentHeadcount}</div>
            <p className="text-xs text-muted-foreground">Active employees</p>
          </CardContent>
        </Card>
      </div>

      {/* Hires vs Terminations chart */}
      <Card>
        <CardHeader>
          <CardTitle>Hires vs Terminations</CardTitle>
          <CardDescription>Monthly comparison for {data.year}</CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[350px] w-full">
              <BarChart data={chartData} margin={{ left: 0, right: 16, top: 8 }}>
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={30} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="hires" fill="var(--color-hires)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="terminations" fill="var(--color-terminations)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground">No data for {data.year}</p>
          )}
        </CardContent>
      </Card>

      {/* Net change */}
      <Card>
        <CardHeader>
          <CardTitle>Net Workforce Change</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-bold ${data.hireCount - data.terminationCount >= 0 ? "text-green-600" : "text-red-600"}`}>
              {data.hireCount - data.terminationCount >= 0 ? "+" : ""}
              {data.hireCount - data.terminationCount}
            </span>
            <span className="text-muted-foreground">
              employees ({data.hireCount} hired, {data.terminationCount} departed)
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
