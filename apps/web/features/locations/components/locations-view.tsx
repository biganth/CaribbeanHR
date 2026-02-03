"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocationList } from "./location-list";
import { LocationForm } from "./location-form";
import { LocationDeleteDialog } from "./location-delete-dialog";
import type { LocationListRow } from "../actions/list-locations";

interface LocationsViewProps {
  listData: LocationListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export function LocationsView({ listData, pagination }: LocationsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<LocationListRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
    employeeCount: number;
  } | null>(null);

  const handleEdit = useCallback((loc: LocationListRow) => {
    setEditData(loc);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback(
    (loc: { id: string; name: string; employeeCount: number }) => {
      setDeleteTarget({
        id: loc.id,
        name: loc.name,
        employeeCount: loc.employeeCount,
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
      router.push(`/locations?${params.toString()}`);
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
            placeholder="Search locations..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => handleSearch(val), 300);
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <Button onClick={handleCreate}>Create Location</Button>
      </div>

      {/* List */}
      <LocationList
        data={listData}
        pagination={pagination}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create / Edit Dialog */}
      <LocationForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
      />

      {/* Delete Confirmation */}
      <LocationDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        location={deleteTarget}
      />
    </>
  );
}
