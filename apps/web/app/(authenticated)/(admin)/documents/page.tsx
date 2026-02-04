import { Suspense } from "react";
import Link from "next/link";
import { Plus, FileText, PenTool } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listDocuments } from "@/features/documents/actions/documents";
import { listDocumentCategories } from "@/features/documents/actions/document-categories";
import { DocumentTable } from "@/features/documents/components/document-table";
import { DocumentFilters } from "@/features/documents/components/document-filters";
import { CategorySidebar } from "@/features/documents/components/category-sidebar";
import type { DocumentListRow } from "@/features/documents/types";

interface DocumentsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function DocumentsPage({
  searchParams,
}: DocumentsPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const categoryId = parseParam(params.categoryId) || undefined;
  const status = parseParam(params.status) as
    | "draft"
    | "active"
    | "archived"
    | "expired"
    | undefined;
  const sortBy = (parseParam(params.sortBy) as
    | "title"
    | "createdAt"
    | "updatedAt"
    | "fileSize") || "createdAt";
  const sortOrder = (parseParam(params.sortOrder) as "asc" | "desc") || "desc";
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  const [documentsResult, categoriesResult] = await Promise.all([
    listDocuments({
      limit,
      offset,
      search,
      categoryId,
      status,
      sortBy,
      sortOrder,
    }),
    listDocumentCategories({ includeInactive: false }),
  ]);

  const docs: DocumentListRow[] = documentsResult.success
    ? (documentsResult.data?.data ?? [])
    : [];
  const total = documentsResult.success
    ? (documentsResult.data?.total ?? 0)
    : 0;
  const pagination = {
    total,
    limit,
    offset,
    hasMore: offset + limit < total,
  };

  const categories = categoriesResult.success
    ? (categoriesResult.data ?? [])
    : [];

  // Flatten categories for the filter dropdown
  const flatCategories: { id: string; name: string }[] = [];
  function flattenCategories(
    nodes: typeof categories,
    prefix: string = "",
  ) {
    for (const node of nodes) {
      flatCategories.push({
        id: node.id,
        name: prefix ? `${prefix} / ${node.name}` : node.name,
      });
      if (node.children.length > 0) {
        flattenCategories(node.children, prefix ? `${prefix} / ${node.name}` : node.name);
      }
    }
  }
  flattenCategories(categories);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">
            Manage your organization&apos;s documents and files
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/documents/signatures">
              <PenTool className="mr-2 h-4 w-4" />
              E-Signatures
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/documents/templates">
              <FileText className="mr-2 h-4 w-4" />
              Templates
            </Link>
          </Button>
          <Button asChild>
            <Link href="/documents/upload">
              <Plus className="mr-2 h-4 w-4" />
              Upload Document
            </Link>
          </Button>
        </div>
      </div>

      <Suspense fallback={<FiltersSkeleton />}>
        <DocumentFilters categories={flatCategories} />
      </Suspense>

      {!documentsResult.success ? (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load documents: {documentsResult.error}
        </div>
      ) : (
        <div className="flex gap-6">
          <Suspense fallback={null}>
            <CategorySidebar categories={categories} />
          </Suspense>
          <div className="min-w-0 flex-1">
            <DocumentTable data={docs} pagination={pagination} />
          </div>
        </div>
      )}
    </div>
  );
}

function FiltersSkeleton() {
  return (
    <div className="flex gap-3">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-10 w-[180px]" />
      <Skeleton className="h-10 w-[150px]" />
      <Skeleton className="h-10 w-[160px]" />
    </div>
  );
}
