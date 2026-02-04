import { listDocumentCategoriesFlat } from "@/features/documents/actions/document-categories";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { DocumentUploadForm } from "@/features/documents/components/document-upload-form";

export default async function DocumentUploadPage() {
  const [categoriesResult, employeesResult] = await Promise.all([
    listDocumentCategoriesFlat({ includeInactive: false }),
    listEmployees({
      limit: 500,
      offset: 0,
      employmentStatus: "active",
      sortBy: "lastName",
      sortOrder: "asc",
    }),
  ]);

  const categories = categoriesResult.success
    ? (categoriesResult.data ?? []).map((c) => ({
        id: c.id,
        name: c.name,
      }))
    : [];

  const employees = employeesResult.success
    ? (employeesResult.data?.data ?? []).map((e) => ({
        id: e.id,
        name: `${e.firstName} ${e.lastName}`,
      }))
    : [];

  return <DocumentUploadForm categories={categories} employees={employees} />;
}
