/** Row type returned by the listEmployees action (with joined fields) */
export interface EmployeeListRow {
  id: string;
  firstName: string;
  lastName: string;
  preferredName: string | null;
  workEmail: string;
  employeeNumber: string;
  hireDate: string;
  employmentStatus: "active" | "inactive" | "terminated" | "on_leave" | "suspended";
  employmentType: "full_time" | "part_time" | "contract" | "temporary" | "intern";
  profilePhotoUrl: string | null;
  departmentId: string | null;
  jobTitleId: string | null;
  departmentName: string | null;
  jobTitleName: string | null;
}
