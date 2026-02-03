"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomFieldList } from "./custom-field-list";
import { CustomFieldForm } from "./custom-field-form";
import { CustomFieldDeleteDialog } from "./custom-field-delete-dialog";
import type { CustomFieldListRow } from "../actions/list-custom-fields";

interface CustomFieldsViewProps {
  listData: CustomFieldListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export function CustomFieldsView({
  listData,
  pagination,
}: CustomFieldsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<CustomFieldListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    fieldName: string;
  } | null>(null);

  const handleEdit = useCallback((field: CustomFieldListRow) => {
    setEditData(field);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((field: CustomFieldListRow) => {
    setDeleteTarget({ id: field.id, fieldName: field.fieldName });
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
      router.push(`/settings/custom-fields?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search custom fields..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => handleSearch(val), 300);
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <Button onClick={handleCreate}>Create Field</Button>
      </div>

      {/* List */}
      <CustomFieldList
        data={listData}
        pagination={pagination}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create / Edit Dialog */}
      <CustomFieldForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
      />

      {/* Delete Confirmation */}
      <CustomFieldDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        field={deleteTarget}
      />
    </>
  );
}
