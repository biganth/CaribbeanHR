"use client";

import { useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PolicyListRow } from "../actions/list-policies";

interface PolicyListProps {
  data: PolicyListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  onEdit: (policy: PolicyListRow) => void;
  onDelete: (policy: PolicyListRow) => void;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const POLICY_TYPE_LABELS: Record<string, string> = {
  vacation: "Vacation",
  sick: "Sick",
  personal: "Personal",
  bereavement: "Bereavement",
  maternity: "Maternity",
  paternity: "Paternity",
  unpaid: "Unpaid",
  public_holiday: "Public Holiday",
  compensatory: "Compensatory",
  other: "Other",
};

const ACCRUAL_TYPE_LABELS: Record<string, string> = {
  none: "None",
  annual: "Annual",
  monthly: "Monthly",
  bi_weekly: "Bi-Weekly",
  weekly: "Weekly",
  per_pay_period: "Per Pay Period",
  hours_worked: "Hours Worked",
};

export function PolicyList({
  data,
  pagination,
  onEdit,
  onDelete,
}: PolicyListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentPage = Math.floor(pagination.offset / pagination.limit) + 1;
  const totalPages = Math.ceil(pagination.total / pagination.limit);

  const columns: ColumnDef<PolicyListRow>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div
            className="h-3 w-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: row.original.colorHex ?? "#3B82F6" }}
          />
          <div>
            <div className="font-medium">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">
              {row.original.code}
            </div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "policyType",
      header: "Type",
      cell: ({ row }) => (
        <Badge variant="outline">
          {POLICY_TYPE_LABELS[row.original.policyType] ?? row.original.policyType}
        </Badge>
      ),
    },
    {
      accessorKey: "accrualType",
      header: "Accrual",
      cell: ({ row }) =>
        ACCRUAL_TYPE_LABELS[row.original.accrualType] ?? row.original.accrualType,
    },
    {
      accessorKey: "accrualAmount",
      header: "Amount",
      cell: ({ row }) => {
        const amount = row.original.accrualAmount;
        const unit = row.original.accrualUnit;
        if (row.original.accrualType === "none") return "—";
        return `${amount} ${unit}/yr`;
      },
    },
    {
      accessorKey: "requiresApproval",
      header: "Approval",
      cell: ({ row }) =>
        row.original.requiresApproval ? "Required" : "Auto",
    },
    {
      accessorKey: "isStatutory",
      header: "Statutory",
      cell: ({ row }) =>
        row.original.isStatutory ? (
          <Badge variant="secondary">Yes</Badge>
        ) : (
          "No"
        ),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? "default" : "secondary"}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const policy = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(policy)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onDelete(policy)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: totalPages,
  });

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value !== null) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }
      startTransition(() => {
        router.push(`/time-off/policies?${params.toString()}`);
      });
    },
    [router, searchParams],
  );

  const goToPage = (page: number) => {
    const newOffset = (page - 1) * pagination.limit;
    updateParams({ offset: newOffset > 0 ? String(newOffset) : null });
  };

  const setPageSize = (size: string) => {
    updateParams({ limit: size, offset: null });
  };

  if (data.length === 0 && pagination.total === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
        <h3 className="mt-4 text-lg font-semibold">No policies found</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Try adjusting your search or create a new time-off policy.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(
                      cell.column.columnDef.cell,
                      cell.getContext(),
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination controls */}
      <div className="flex items-center justify-between px-2">
        <div className="text-sm text-muted-foreground">
          Showing {pagination.offset + 1}–
          {Math.min(pagination.offset + pagination.limit, pagination.total)} of{" "}
          {pagination.total} policies
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm">Rows per page</span>
            <Select
              value={String(pagination.limit)}
              onValueChange={setPageSize}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="text-sm font-medium">
            Page {currentPage} of {totalPages}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(1)}
              disabled={currentPage <= 1 || isPending}
              aria-label="First page"
            >
              &laquo;
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1 || isPending}
              aria-label="Previous page"
            >
              &lsaquo;
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= totalPages || isPending}
              aria-label="Next page"
            >
              &rsaquo;
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(totalPages)}
              disabled={currentPage >= totalPages || isPending}
              aria-label="Last page"
            >
              &raquo;
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
