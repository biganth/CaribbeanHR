import { notFound } from "next/navigation";

import { getTemplate } from "@/features/documents/actions/document-templates";
import { listDocumentCategoriesFlat } from "@/features/documents/actions/document-categories";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { GenerateDocumentForm } from "@/features/documents/components/generate-document-form";

interface GeneratePageProps {
  params: Promise<{ id: string }>;
}

export default async function GenerateFromTemplatePage({
  params,
}: GeneratePageProps) {
  const { id } = await params;

  const [templateResult, categoriesResult, employeesResult] =
    await Promise.all([
      getTemplate({ id }),
      listDocumentCategoriesFlat({ includeInactive: false }),
      listEmployees({
        limit: 500,
        offset: 0,
        employmentStatus: "active",
        sortBy: "lastName",
        sortOrder: "asc",
      }),
    ]);

  if (!templateResult.success || !templateResult.data) {
    notFound();
  }

  if (templateResult.data.status !== "active") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">
          Template Not Available
        </h1>
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          This template is not active and cannot be used to generate documents.
        </div>
      </div>
    );
  }

  const categories =
    (categoriesResult.success ? categoriesResult.data : [])?.map((c) => ({
      id: c.id,
      name: c.name,
    })) ?? [];

  const employees = employeesResult.success
    ? (employeesResult.data?.data ?? []).map((e) => ({
        id: e.id,
        name: `${e.firstName} ${e.lastName}`,
      }))
    : [];

  return (
    <GenerateDocumentForm
      template={templateResult.data}
      categories={categories}
      employees={employees}
    />
  );
}
