import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { listTemplates } from "@/features/documents/actions/document-templates";
import { TemplateTable } from "@/features/documents/components/template-table";
import type { TemplateListRow } from "@/features/documents/types";

export default async function TemplatesPage() {
  const result = await listTemplates({ limit: 50, offset: 0 });

  const templates: TemplateListRow[] = result.success
    ? (result.data?.rows ?? [])
    : [];
  const total = result.success ? (result.data?.total ?? 0) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Document Templates
          </h1>
          <p className="text-muted-foreground">
            Create and manage templates for generating documents with
            placeholders
          </p>
        </div>
        <Button asChild>
          <Link href="/documents/templates/new">
            <Plus className="mr-2 h-4 w-4" />
            New Template
          </Link>
        </Button>
      </div>

      {!result.success ? (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load templates: {result.error}
        </div>
      ) : (
        <TemplateTable data={templates} total={total} />
      )}
    </div>
  );
}
