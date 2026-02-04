"use client";

import { Pie, PieChart, Cell } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

const STATUS_COLORS: Record<string, string> = {
  active: "hsl(var(--chart-1))",
  on_leave: "hsl(var(--chart-2))",
  terminated: "hsl(var(--chart-3))",
  inactive: "hsl(var(--chart-4))",
  suspended: "hsl(var(--chart-5))",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  on_leave: "On Leave",
  terminated: "Terminated",
  inactive: "Inactive",
  suspended: "Suspended",
};

interface StatusChartProps {
  data: { status: string; count: number }[];
}

export function StatusChart({ data }: StatusChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-[250px] items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  const chartConfig = data.reduce(
    (acc, item) => {
      acc[item.status] = {
        label: STATUS_LABELS[item.status] ?? item.status,
        color: STATUS_COLORS[item.status] ?? "hsl(var(--chart-1))",
      };
      return acc;
    },
    {} as ChartConfig,
  );

  return (
    <ChartContainer config={chartConfig} className="h-[250px] w-full">
      <PieChart>
        <ChartTooltip content={<ChartTooltipContent nameKey="status" />} />
        <Pie
          data={data}
          dataKey="count"
          nameKey="status"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={80}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell
              key={entry.status}
              fill={STATUS_COLORS[entry.status] ?? "hsl(var(--chart-1))"}
            />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="status" />} />
      </PieChart>
    </ChartContainer>
  );
}
