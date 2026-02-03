"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PolicyList } from "./policy-list";
import { PolicyForm } from "./policy-form";
import { PolicyDeleteDialog } from "./policy-delete-dialog";
import type { PolicyListRow } from "../actions/list-policies";

interface PoliciesViewProps {
  listData: PolicyListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export function PoliciesView({ listData, pagination }: PoliciesViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<PolicyListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const handleEdit = useCallback((policy: PolicyListRow) => {
    setEditData(policy);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback(
    (policy: { id: string; name: string }) => {
      setDeleteTarget({ id: policy.id, name: policy.name });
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
      router.push(`/time-off/policies?${params.toString()}`);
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
            placeholder="Search policies..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => handleSearch(val), 300);
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <Button onClick={handleCreate}>Create Policy</Button>
      </div>

      {/* List */}
      <PolicyList
        data={listData}
        pagination={pagination}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create / Edit Dialog */}
      <PolicyForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
      />

      {/* Delete Confirmation */}
      <PolicyDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        policy={deleteTarget}
      />
    </>
  );
}
