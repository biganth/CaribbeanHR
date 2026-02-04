import { notFound } from "next/navigation";

import { getTemplate } from "@/features/documents/actions/document-templates";
import { listDocumentCategoriesFlat } from "@/features/documents/actions/document-categories";
import { TemplateForm } from "@/features/documents/components/template-form";

interface EditTemplatePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditTemplatePage({
  params,
}: EditTemplatePageProps) {
  const { id } = await params;

  const [templateResult, categoriesResult] = await Promise.all([
    getTemplate({ id }),
    listDocumentCategoriesFlat({ includeInactive: false }),
  ]);

  if (!templateResult.success || !templateResult.data) {
    notFound();
  }

  const categories = (categoriesResult.success ? categoriesResult.data : [])?.map(
    (c) => ({ id: c.id, name: c.name }),
  ) ?? [];

  return <TemplateForm template={templateResult.data} categories={categories} />;
}
