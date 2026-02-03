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

/** Full employee data returned by getEmployee (with joined display names) */
export interface EmployeeDetailData {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  preferredName: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  maritalStatus: string | null;
  nationality: string | null;

  personalEmail: string | null;
  workEmail: string;
  personalPhone: string | null;
  workPhone: string | null;
  mobilePhone: string | null;

  employeeNumber: string;
  hireDate: string;
  originalHireDate: string | null;
  terminationDate: string | null;
  employmentStatus: "active" | "inactive" | "terminated" | "on_leave" | "suspended";
  employmentType: "full_time" | "part_time" | "contract" | "temporary" | "intern";

  jobTitleId: string | null;
  departmentId: string | null;
  divisionId: string | null;
  locationId: string | null;
  reportsTo: string | null;

  salaryAmount: string | null;
  salaryCurrency: string | null;
  payFrequency: string | null;
  payType: string | null;

  nationalId: string | null;
  nisNumber: string | null;
  taxId: string | null;
  workPermitNumber: string | null;
  workPermitExpiry: string | null;

  emergencyContactName: string | null;
  emergencyContactRelationship: string | null;
  emergencyContactPhone: string | null;

  profilePhotoUrl: string | null;

  // Joined display names
  departmentName: string | null;
  divisionName: string | null;
  locationName: string | null;
  jobTitleName: string | null;
  managerName: string | null;
  canViewSalary: boolean;
}

/** A single employment history record with joined display names */
export interface EmploymentHistoryRecord {
  id: string;
  employeeId: string;
  effectiveDate: string;
  changeType:
    | "hire"
    | "promotion"
    | "demotion"
    | "transfer"
    | "title_change"
    | "department_change"
    | "salary_change"
    | "status_change"
    | "termination"
    | "rehire";

  previousJobTitleId: string | null;
  previousDepartmentId: string | null;
  previousLocationId: string | null;
  previousReportsTo: string | null;
  previousSalary: string | null;
  previousEmploymentStatus: string | null;

  newJobTitleId: string | null;
  newDepartmentId: string | null;
  newLocationId: string | null;
  newReportsTo: string | null;
  newSalary: string | null;
  newEmploymentStatus: string | null;

  reason: string | null;
  notes: string | null;
  createdAt: Date | string;
  createdBy: string | null;

  // Joined display names
  previousDepartmentName: string | null;
  newDepartmentName: string | null;
  previousLocationName: string | null;
  newLocationName: string | null;
  previousJobTitleName: string | null;
  newJobTitleName: string | null;
  changedByName: string | null;
}

/** Reference data for dropdowns in the employee form */
export interface ReferenceData {
  departments: { id: string; name: string }[];
  divisions: { id: string; name: string }[];
  locations: { id: string; name: string }[];
  jobTitles: { id: string; name: string }[];
  employees: { id: string; name: string }[];
}
