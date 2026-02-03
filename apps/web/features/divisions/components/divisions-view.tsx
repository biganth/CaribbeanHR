"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DivisionList } from "./division-list";
import { DivisionForm } from "./division-form";
import { DivisionDeleteDialog } from "./division-delete-dialog";
import type { DivisionListRow } from "../actions/list-divisions";

interface ReferenceItem {
  id: string;
  name: string;
}

interface DivisionsViewProps {
  listData: DivisionListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  employees: ReferenceItem[];
}

export function DivisionsView({
  listData,
  pagination,
  employees,
}: DivisionsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<DivisionListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
    employeeCount: number;
  } | null>(null);

  const handleEdit = useCallback((div: DivisionListRow) => {
    setEditData(div);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback(
    (div: { id: string; name: string; employeeCount: number }) => {
      setDeleteTarget({
        id: div.id,
        name: div.name,
        employeeCount: div.employeeCount,
      });
    },
    [],
  );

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
      router.push(`/divisions?${params.toString()}`);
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
            placeholder="Search divisions..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => handleSearch(val), 300);
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <Button onClick={handleCreate}>Create Division</Button>
      </div>

      {/* List */}
      <DivisionList
        data={listData}
        pagination={pagination}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create / Edit Dialog */}
      <DivisionForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
        employees={employees}
      />

      {/* Delete Confirmation */}
      <DivisionDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        division={deleteTarget}
      />
    </>
  );
}
