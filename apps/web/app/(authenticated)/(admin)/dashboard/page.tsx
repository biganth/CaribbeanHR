import {
  Users,
  Building2,
  Clock,
  UserPlus,
  ClipboardCheck,
  FileWarning,
  TrendingUp,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  getDashboardMetrics,
  getDepartmentBreakdown,
  getStatusDistribution,
  getRecentActivity,
  getHiringTrend,
} from "@/features/dashboard/actions/dashboard-metrics";
import { DepartmentChart } from "@/features/dashboard/components/department-chart";
import { StatusChart } from "@/features/dashboard/components/status-chart";
import { HiringTrendChart } from "@/features/dashboard/components/hiring-trend-chart";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";

export default async function DashboardPage() {
  const [metricsResult, departmentsResult, statusResult, activityResult, hiringResult] =
    await Promise.all([
      getDashboardMetrics({}),
      getDepartmentBreakdown({}),
      getStatusDistribution({}),
      getRecentActivity({}),
      getHiringTrend({}),
    ]);

  const metrics = metricsResult.success ? metricsResult.data : null;
  const departmentData = departmentsResult.success ? departmentsResult.data : [];
  const statusData = statusResult.success ? statusResult.data : [];
  const activityData = activityResult.success ? activityResult.data : [];
  const hiringData = hiringResult.success ? hiringResult.data : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">HR Dashboard</h2>
        <p className="text-muted-foreground">
          Overview of your workforce and HR operations
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Employees
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.totalEmployees ?? "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics?.activeEmployees ?? 0} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Departments</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.totalDepartments ?? "—"}
            </div>
            <p className="text-xs text-muted-foreground">Active departments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Time Off
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.pendingTimeOff ?? "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              Requests awaiting approval
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Hires</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.newHiresThisMonth ?? "—"}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary KPI row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Onboarding
            </CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.activeOnboarding ?? "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              Sessions in progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Expiring Documents
            </CardTitle>
            <FileWarning className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.expiringDocuments ?? "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              Expiring within 30 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Workforce Growth
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hiringData.length > 0
                ? hiringData.reduce((sum, d) => sum + d.count, 0)
                : "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              Hires in the past 12 months
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Headcount by Department</CardTitle>
            <CardDescription>
              Employee distribution across departments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DepartmentChart data={departmentData} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Employment Status</CardTitle>
            <CardDescription>Current workforce status breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <StatusChart data={statusData} />
          </CardContent>
        </Card>
      </div>

      {/* Hiring trend + Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Hiring Trend</CardTitle>
            <CardDescription>
              New hires per month over the past 12 months
            </CardDescription>
          </CardHeader>
          <CardContent>
            <HiringTrendChart data={hiringData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest employment changes and events
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RecentActivity data={activityData} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
