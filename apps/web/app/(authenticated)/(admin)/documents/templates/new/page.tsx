import { listDocumentCategoriesFlat } from "@/features/documents/actions/document-categories";
import { TemplateForm } from "@/features/documents/components/template-form";

export default async function NewTemplatePage() {
  const categoriesResult = await listDocumentCategoriesFlat({
    includeInactive: false,
  });

  const categories = (categoriesResult.success ? categoriesResult.data : [])?.map(
    (c) => ({ id: c.id, name: c.name }),
  ) ?? [];

  return <TemplateForm categories={categories} />;
}
