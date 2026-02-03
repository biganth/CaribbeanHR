/** A single node in the org chart tree */
export interface OrgChartNode {
  id: string;
  firstName: string;
  lastName: string;
  preferredName: string | null;
  employeeNumber: string;
  profilePhotoUrl: string | null;
  employmentStatus:
    | "active"
    | "inactive"
    | "terminated"
    | "on_leave"
    | "suspended";
  jobTitle: string | null;
  departmentName: string | null;
  divisionName: string | null;
  locationName: string | null;
  reportsTo: string | null;
  directReportCount: number;
  depth: number;
  children: OrgChartNode[];
}
