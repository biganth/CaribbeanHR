"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { List, GitBranch, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { DepartmentList } from "./department-list";
import { DepartmentTree } from "./department-tree";
import { DepartmentForm } from "./department-form";
import { DepartmentDeleteDialog } from "./department-delete-dialog";
import type { DepartmentListRow } from "../actions/list-departments";
import type { DepartmentTreeNode } from "../actions/get-department-tree";

interface ReferenceItem {
  id: string;
  name: string;
}

interface DepartmentsViewProps {
  listData: DepartmentListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  treeData: DepartmentTreeNode[];
  departments: ReferenceItem[];
  employees: ReferenceItem[];
  initialView: "list" | "tree";
}

export function DepartmentsView({
  listData,
  pagination,
  treeData,
  departments,
  employees,
  initialView,
}: DepartmentsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [view, setView] = useState<"list" | "tree">(initialView);
  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<DepartmentListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
    employeeCount: number;
  } | null>(null);

  const handleEdit = useCallback(
    (dept: { id: string; name: string; code: string; description: string | null; parentId: string | null; departmentHeadId: string | null; costCenter: string | null; isActive: boolean }) => {
      setEditData(dept as DepartmentListRow);
      setFormOpen(true);
    },
    [],
  );

  const handleDelete = useCallback(
    (dept: { id: string; name: string; employeeCount: number }) => {
      setDeleteTarget({
        id: dept.id,
        name: dept.name,
        employeeCount: dept.employeeCount,
      });
    },
    [],
  );

  const handleCreate = useCallback(() => {
    setEditData(null);
    setFormOpen(true);
  }, []);

  const handleFormClose = useCallback(
    (open: boolean) => {
      setFormOpen(open);
      if (!open) setEditData(null);
    },
    [],
  );

  const handleViewChange = useCallback(
    (value: string) => {
      if (value === "list" || value === "tree") {
        setView(value);
        const params = new URLSearchParams(searchParams.toString());
        params.set("view", value);
        router.push(`/departments?${params.toString()}`);
      }
    },
    [router, searchParams],
  );

  const handleSearch = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set("search", value);
      } else {
        params.delete("search");
      }
      params.delete("offset");
      router.push(`/departments?${params.toString()}`);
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
            placeholder="Search departments..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(
                () => handleSearch(val),
                300,
              );
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={handleViewChange}
            className="border rounded-md"
          >
            <ToggleGroupItem value="list" aria-label="List view" className="px-3">
              <List className="h-4 w-4 mr-1" />
              List
            </ToggleGroupItem>
            <ToggleGroupItem value="tree" aria-label="Tree view" className="px-3">
              <GitBranch className="h-4 w-4 mr-1" />
              Tree
            </ToggleGroupItem>
          </ToggleGroup>
          <Button onClick={handleCreate}>Create Department</Button>
        </div>
      </div>

      {/* View */}
      {view === "list" ? (
        <DepartmentList
          data={listData}
          pagination={pagination}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      ) : (
        <DepartmentTree
          nodes={treeData}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Create / Edit Dialog */}
      <DepartmentForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
        departments={departments}
        employees={employees}
      />

      {/* Delete Confirmation */}
      <DepartmentDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        department={deleteTarget}
      />
    </>
  );
}
