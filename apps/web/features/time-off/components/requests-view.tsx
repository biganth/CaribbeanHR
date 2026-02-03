"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RequestList } from "./request-list";
import { RequestForm } from "./request-form";
import { RequestStatusDialog } from "./request-status-dialog";
import type { RequestListRow } from "../actions/list-requests";

interface RequestsViewProps {
  listData: RequestListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  policies: { id: string; name: string }[];
  employees: { id: string; name: string }[];
}

export function RequestsView({
  listData,
  pagination,
  policies,
  employees,
}: RequestsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<{
    id: string;
    name: string;
    currentStatus: string;
  } | null>(null);
  const [statusAction, setStatusAction] = useState<
    "approved" | "denied" | "withdrawn" | "cancelled" | null
  >(null);

  const handleStatusChange = useCallback(
    (target: { id: string; name: string; currentStatus: string }, action: "approved" | "denied" | "withdrawn" | "cancelled") => {
      setStatusTarget(target);
      setStatusAction(action);
    },
    [],
  );

  const handleCreate = useCallback(() => {
    setFormOpen(true);
  }, []);

  const handleFormClose = useCallback((open: boolean) => {
    setFormOpen(open);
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
      router.push(`/time-off/requests?${params.toString()}`);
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
            placeholder="Search requests..."
            className="pl-8"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              const timeout = setTimeout(() => handleSearch(val), 300);
              return () => clearTimeout(timeout);
            }}
          />
        </div>
        <Button onClick={handleCreate}>New Request</Button>
      </div>

      {/* List */}
      <RequestList
        data={listData}
        pagination={pagination}
        onStatusChange={handleStatusChange}
      />

      {/* Create Dialog */}
      <RequestForm
        open={formOpen}
        onOpenChange={handleFormClose}
        policies={policies}
        employees={employees}
      />

      {/* Status Change Confirmation */}
      <RequestStatusDialog
        open={!!statusTarget && !!statusAction}
        onOpenChange={(open) => {
          if (!open) {
            setStatusTarget(null);
            setStatusAction(null);
          }
        }}
        request={statusTarget}
        action={statusAction}
      />
    </>
  );
}
