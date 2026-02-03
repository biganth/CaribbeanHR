"use client"

import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Factory, Package, Shield, DollarSign } from "lucide-react"

// Sales data for the last 30 days (in thousands)
const salesData = [
  { day: "1", sales: 3800 },
  { day: "2", sales: 4200 },
  { day: "3", sales: 3900 },
  { day: "4", sales: 4100 },
  { day: "5", sales: 4300 },
  { day: "6", sales: 3700 },
  { day: "7", sales: 3500 },
  { day: "8", sales: 4400 },
  { day: "9", sales: 4600 },
  { day: "10", sales: 4200 },
  { day: "11", sales: 4500 },
  { day: "12", sales: 4300 },
  { day: "13", sales: 3900 },
  { day: "14", sales: 3600 },
  { day: "15", sales: 4700 },
  { day: "16", sales: 4800 },
  { day: "17", sales: 4400 },
  { day: "18", sales: 4600 },
  { day: "19", sales: 4200 },
  { day: "20", sales: 4000 },
  { day: "21", sales: 3800 },
  { day: "22", sales: 4900 },
  { day: "23", sales: 5100 },
  { day: "24", sales: 4700 },
  { day: "25", sales: 4800 },
  { day: "26", sales: 4600 },
  { day: "27", sales: 4400 },
  { day: "28", sales: 4200 },
  { day: "29", sales: 4500 },
  { day: "30", sales: 4300 },
]

// Production data for the last 30 days (in tons)
const productionData = [
  { day: "1", production: 42 },
  { day: "2", production: 45 },
  { day: "3", production: 41 },
  { day: "4", production: 44 },
  { day: "5", production: 46 },
  { day: "6", production: 40 },
  { day: "7", production: 38 },
  { day: "8", production: 47 },
  { day: "9", production: 49 },
  { day: "10", production: 45 },
  { day: "11", production: 48 },
  { day: "12", production: 46 },
  { day: "13", production: 42 },
  { day: "14", production: 39 },
  { day: "15", production: 50 },
  { day: "16", production: 51 },
  { day: "17", production: 47 },
  { day: "18", production: 49 },
  { day: "19", production: 45 },
  { day: "20", production: 43 },
  { day: "21", production: 41 },
  { day: "22", production: 52 },
  { day: "23", production: 54 },
  { day: "24", production: 50 },
  { day: "25", production: 51 },
  { day: "26", production: 49 },
  { day: "27", production: 47 },
  { day: "28", production: 45 },
  { day: "29", production: 48 },
  { day: "30", production: 46 },
]

const salesChartConfig = {
  sales: {
    label: "Sales ($)",
    color: "hsl(221.2 83.2% 53.3%)",
  },
} satisfies ChartConfig

const productionChartConfig = {
  production: {
    label: "Production (tons)",
    color: "hsl(217.2 91.2% 59.8%)",
  },
} satisfies ChartConfig

export function FeedMillOverview() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Feed Mill Overview</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Sales</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$125,400</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+12.3%</span> from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Production</CardTitle>
            <Factory className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">45.2 tons</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+8.2%</span> from yesterday
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Raw Materials</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">850 tons</div>
            <p className="text-xs text-muted-foreground">Current inventory</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quality Score</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">98.7%</div>
            <p className="text-xs text-muted-foreground">Quality compliance</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Sales Performance</CardTitle>
            <CardDescription>Daily sales trends and revenue analysis for the current month</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-6 pb-0">
              <ChartContainer config={salesChartConfig} className="h-[300px] w-full min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={salesData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} tickLine={{ stroke: "hsl(var(--border))" }} />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      tickLine={{ stroke: "hsl(var(--border))" }}
                      axisLine={{ stroke: "hsl(var(--border))" }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="linear"
                      dataKey="sales"
                      stroke="var(--color-sales)"
                      strokeWidth={2}
                      dot={{ fill: "var(--color-sales)", strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: "var(--color-sales)", strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Production Trends</CardTitle>
            <CardDescription>Daily production output and efficiency metrics for the current month</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-6 pb-0">
              <ChartContainer config={productionChartConfig} className="h-[300px] w-full min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={productionData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} tickLine={{ stroke: "hsl(var(--border))" }} />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      tickLine={{ stroke: "hsl(var(--border))" }}
                      axisLine={{ stroke: "hsl(var(--border))" }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="linear"
                      dataKey="production"
                      stroke="var(--color-production)"
                      strokeWidth={2}
                      dot={{ fill: "var(--color-production)", strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: "var(--color-production)", strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
