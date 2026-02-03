"use client";

import { useState, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HolidayList } from "./holiday-list";
import { HolidayForm } from "./holiday-form";
import { HolidayDeleteDialog } from "./holiday-delete-dialog";

export type HolidayRow = {
  id: string;
  name: string;
  date: string;
  year: number;
  isObserved: boolean;
  observedDate: string | null;
  country: string;
  isMandatory: boolean;
  orgId: string;
  createdAt: Date;
  createdBy: string | null;
};

interface HolidaysViewProps {
  listData: HolidayRow[];
  currentYear: number;
}

export function HolidaysView({ listData, currentYear }: HolidaysViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<HolidayRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear - 2; y <= currentYear + 2; y++) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  const selectedYear = Number(searchParams.get("year")) || currentYear;

  const handleEdit = useCallback((holiday: HolidayRow) => {
    setEditData(holiday);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback(
    (holiday: { id: string; name: string }) => {
      setDeleteTarget({ id: holiday.id, name: holiday.name });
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
      router.push(`/time-off/holidays?${params.toString()}`);
    },
    [router, searchParams],
  );

  const handleYearChange = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && Number(value) !== currentYear) {
        params.set("year", value);
      } else {
        params.delete("year");
      }
      router.push(`/time-off/holidays?${params.toString()}`);
    },
    [router, searchParams, currentYear],
  );

  // Client-side search filtering
  const search = searchParams.get("search")?.toLowerCase() ?? "";
  const filteredData = search
    ? listData.filter((h) => h.name.toLowerCase().includes(search))
    : listData;

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search holidays..."
              className="pl-8"
              defaultValue={searchParams.get("search") ?? ""}
              onChange={(e) => {
                const val = e.target.value;
                const timeout = setTimeout(() => handleSearch(val), 300);
                return () => clearTimeout(timeout);
              }}
            />
          </div>
          <Select
            value={String(selectedYear)}
            onValueChange={handleYearChange}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handleCreate}>Add Holiday</Button>
      </div>

      {/* List */}
      <HolidayList
        data={filteredData}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create / Edit Dialog */}
      <HolidayForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editData={editData}
        defaultYear={selectedYear}
      />

      {/* Delete Confirmation */}
      <HolidayDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        holiday={deleteTarget}
      />
    </>
  );
}
