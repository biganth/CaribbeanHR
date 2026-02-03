import { getOrgChart } from "@/features/org-chart/actions/get-org-chart";
import { listDepartments } from "@/features/departments/actions/list-departments";
import { listDivisions } from "@/features/divisions/actions/list-divisions";
import { OrgChartView } from "@/features/org-chart/components/org-chart-view";

export default async function OrgChartPage() {
  // Fetch org chart tree and filter options in parallel
  const [orgChartResult, departmentsResult, divisionsResult] =
    await Promise.all([
      getOrgChart({}),
      listDepartments({
        limit: 100,
        offset: 0,
        sortBy: "name",
        sortOrder: "asc",
      }),
      listDivisions({
        limit: 100,
        offset: 0,
        sortBy: "name",
        sortOrder: "asc",
      }),
    ]);

  const nodes =
    orgChartResult.success && orgChartResult.data ? orgChartResult.data : [];

  const departments =
    departmentsResult.success && departmentsResult.data
      ? departmentsResult.data.data.map((d) => ({ id: d.id, name: d.name }))
      : [];

  const divisions =
    divisionsResult.success && divisionsResult.data
      ? divisionsResult.data.data.map((d) => ({ id: d.id, name: d.name }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Organization Chart
        </h1>
        <p className="text-muted-foreground">
          Visual hierarchy of employee reporting relationships.
        </p>
      </div>

      <OrgChartView
        initialNodes={nodes}
        departments={departments}
        divisions={divisions}
      />
    </div>
  );
}
