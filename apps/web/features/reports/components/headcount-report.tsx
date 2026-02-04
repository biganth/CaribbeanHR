"use client";

import { Bar, BarChart, XAxis, YAxis, Pie, PieChart, Cell } from "recharts";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  active: "Active",
  on_leave: "On Leave",
  terminated: "Terminated",
  inactive: "Inactive",
  suspended: "Suspended",
};

const TYPE_LABELS: Record<string, string> = {
  full_time: "Full-Time",
  part_time: "Part-Time",
  contract: "Contract",
  temporary: "Temporary",
  intern: "Intern",
};

const PIE_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

interface HeadcountReportProps {
  data: {
    total: number;
    byDepartment: { departmentName: string; count: number }[];
    byStatus: { status: string; count: number }[];
    byType: { type: string; count: number }[];
    byLocation: { locationName: string; count: number }[];
  };
  filters: {
    departments: { id: string; name: string }[];
    locations: { id: string; name: string }[];
    divisions: { id: string; name: string }[];
  };
}

export function HeadcountReport({ data, filters }: HeadcountReportProps) {
  const deptConfig: ChartConfig = {
    count: { label: "Employees", color: "hsl(var(--chart-1))" },
  };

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

  const typeConfig = data.byType.reduce(
    (acc, item, i) => {
      acc[item.type] = {
        label: TYPE_LABELS[item.type] ?? item.type,
        color: PIE_COLORS[i % PIE_COLORS.length],
      };
      return acc;
    },
    {} as ChartConfig,
  );

  const handleExportCsv = () => {
    exportToCsv(
      data.byDepartment,
      [
        { header: "Department", accessor: (r) => r.departmentName },
        { header: "Employee Count", accessor: (r) => r.count },
      ],
      `headcount-report-${new Date().toISOString().split("T")[0]}.csv`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="flex items-center justify-between">
        <Card className="flex-1">
          <CardHeader>
            <CardTitle className="text-lg">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{data.total}</span>
              <span className="text-muted-foreground">total employees</span>
            </div>
          </CardContent>
        </Card>
        <div className="ml-4">
          <ExportButton onExportCsv={handleExportCsv} />
        </div>
      </div>

      {/* Department breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>By Department</CardTitle>
          <CardDescription>
            Employee count per department
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.byDepartment.length > 0 ? (
            <ChartContainer config={deptConfig} className="h-[350px] w-full">
              <BarChart
                data={data.byDepartment}
                layout="vertical"
                margin={{ left: 0, right: 16 }}
              >
                <YAxis
                  dataKey="departmentName"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={140}
                  tick={{ fontSize: 12 }}
                />
                <XAxis type="number" hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground">No data</p>
          )}
        </CardContent>
      </Card>

      {/* Status & Type side by side */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>By Status</CardTitle>
          </CardHeader>
          <CardContent>
            {data.byStatus.length > 0 ? (
              <ChartContainer config={statusConfig} className="h-[250px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="status" />} />
                  <Pie
                    data={data.byStatus}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                  >
                    {data.byStatus.map((entry, i) => (
                      <Cell key={entry.status} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <ChartLegend content={<ChartLegendContent nameKey="status" />} />
                </PieChart>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">No data</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By Employment Type</CardTitle>
          </CardHeader>
          <CardContent>
            {data.byType.length > 0 ? (
              <ChartContainer config={typeConfig} className="h-[250px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="type" />} />
                  <Pie
                    data={data.byType}
                    dataKey="count"
                    nameKey="type"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                  >
                    {data.byType.map((entry, i) => (
                      <Cell key={entry.type} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <ChartLegend content={<ChartLegendContent nameKey="type" />} />
                </PieChart>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground">No data</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* By Location */}
      {data.byLocation.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>By Location</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.byLocation.map((loc) => (
                <div key={loc.locationName} className="flex items-center justify-between">
                  <span className="text-sm">{loc.locationName}</span>
                  <Badge variant="secondary">{loc.count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
