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

/** Reference data for dropdowns in the employee form */
export interface ReferenceData {
  departments: { id: string; name: string }[];
  divisions: { id: string; name: string }[];
  locations: { id: string; name: string }[];
  jobTitles: { id: string; name: string }[];
  employees: { id: string; name: string }[];
}
