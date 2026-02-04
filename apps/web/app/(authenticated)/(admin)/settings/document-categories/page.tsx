import { listDocumentCategories } from "@/features/documents/actions/document-categories";
import { CategoryAdmin } from "@/features/documents/components/category-admin";

export default async function DocumentCategoriesPage() {
  const categoriesResult = await listDocumentCategories({
    includeInactive: true,
  });

  const categories = categoriesResult.success
    ? (categoriesResult.data ?? [])
    : [];

  return (
    <>
      {!categoriesResult.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load categories: {categoriesResult.error}
        </div>
      )}
      <CategoryAdmin categories={categories} />
    </>
  );
}
