"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JobTitleList } from "./job-title-list";
import { JobTitleForm } from "./job-title-form";
import { JobTitleDeleteDialog } from "./job-title-delete-dialog";
import type { JobTitleListRow } from "../actions/list-job-titles";

interface ReferenceItem {
  id: string;
  name: string;
}

interface JobTitlesViewProps {
  listData: JobTitleListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  departments: ReferenceItem[];
}

export function JobTitlesView({
  listData,
  pagination,
  departments,
}: JobTitlesViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<JobTitleListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
    employeeCount: number;
  } | null>(null);

  const handleEdit = useCallback((jt: JobTitleListRow) => {
    setEditData(jt);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback(
    (jt: { id: string; title: string; employeeCount: number }) => {
      setDeleteTarget({
        id: jt.id,
        title: jt.title,
        employeeCount: jt.employeeCount,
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
      router.push(`/job-titles?${params.toString()}`);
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
            placeholder="Search job titles..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => handleSearch(val), 300);
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <Button onClick={handleCreate}>Create Job Title</Button>
      </div>

      {/* List */}
      <JobTitleList
        data={listData}
        pagination={pagination}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create / Edit Dialog */}
      <JobTitleForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
        departments={departments}
      />

      {/* Delete Confirmation */}
      <JobTitleDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        jobTitle={deleteTarget}
      />
    </>
  );
}
