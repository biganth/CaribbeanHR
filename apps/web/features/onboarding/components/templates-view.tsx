"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TemplateList } from "./template-list";
import { TemplateForm } from "./template-form";
import { TemplateDeleteDialog } from "./template-delete-dialog";
import type { TemplateListRow } from "../actions/list-templates";

interface TemplatesViewProps {
  listData: TemplateListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  departments: Array<{ id: string; name: string }>;
}

export function TemplatesView({ listData, pagination, departments }: TemplatesViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<TemplateListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const handleEdit = useCallback((template: TemplateListRow) => {
    setEditData(template);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((template: { id: string; name: string }) => {
    setDeleteTarget(template);
  }, []);

  const handleCreate = useCallback(() => {
    setEditData(null);
    setFormOpen(true);
  }, []);

  const handleFormClose = useCallback((open: boolean) => {
    setFormOpen(open);
    if (!open) setEditData(null);
  }, []);

  const handleSearch = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set("search", value);
      } else {
        params.delete("search");
      }
      params.delete("offset");
      router.push(`/onboarding/templates?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search templates..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => handleSearch(val), 300);
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Create Template
        </Button>
      </div>

      <TemplateList
        data={listData}
        pagination={pagination}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      <TemplateForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
        departments={departments}
      />

      <TemplateDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        template={deleteTarget}
      />
    </>
  );
}
