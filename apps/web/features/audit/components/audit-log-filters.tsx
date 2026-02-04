"use client";

import { useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface AuditLogFiltersProps {
  tableNames: string[];
}

export function AuditLogFilters({ tableNames }: AuditLogFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value !== null && value !== "") {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }
      // Reset offset when filtering
      params.delete("offset");
      startTransition(() => {
        router.push(`/audit-log?${params.toString()}`);
      });
    },
    [router, searchParams],
  );

  const currentTable = searchParams.get("tableName") || "";
  const currentAction = searchParams.get("action") || "";

  return (
    <div className="flex flex-wrap gap-3">
      <Select
        value={currentTable || "all"}
        onValueChange={(v) =>
          updateParams({ tableName: v === "all" ? null : v })
        }
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="All tables" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All tables</SelectItem>
          {tableNames.map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={currentAction || "all"}
        onValueChange={(v) =>
          updateParams({ action: v === "all" ? null : v })
        }
      >
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="All actions" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All actions</SelectItem>
          <SelectItem value="INSERT">INSERT</SelectItem>
          <SelectItem value="UPDATE">UPDATE</SelectItem>
          <SelectItem value="DELETE">DELETE</SelectItem>
        </SelectContent>
      </Select>

      {(currentTable || currentAction) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => updateParams({ tableName: null, action: null })}
        >
          <X className="h-4 w-4 mr-1" />
          Clear filters
        </Button>
      )}
    </div>
  );
}
