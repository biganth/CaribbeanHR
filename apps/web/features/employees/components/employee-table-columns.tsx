"use client";

import { type ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { MoreHorizontal, Eye, Pencil } from "lucide-react";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { EmployeeListRow } from "../types";

const statusVariants: Record<
  EmployeeListRow["employmentStatus"],
  "default" | "secondary" | "destructive" | "outline"
> = {
  active: "default",
  on_leave: "secondary",
  inactive: "outline",
  suspended: "destructive",
  terminated: "destructive",
};

const statusLabels: Record<EmployeeListRow["employmentStatus"], string> = {
  active: "Active",
  on_leave: "On Leave",
  inactive: "Inactive",
  suspended: "Suspended",
  terminated: "Terminated",
};

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export const employeeColumns: ColumnDef<EmployeeListRow>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => {
      const { firstName, lastName, preferredName, profilePhotoUrl, workEmail } =
        row.original;
      const displayName = preferredName
        ? `${preferredName} ${lastName}`
        : `${firstName} ${lastName}`;

      return (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            {profilePhotoUrl && (
              <AvatarImage src={profilePhotoUrl} alt={displayName} />
            )}
            <AvatarFallback className="text-xs">
              {getInitials(firstName, lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate font-medium">{displayName}</div>
            <div className="truncate text-xs text-muted-foreground">
              {workEmail}
            </div>
          </div>
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "employeeNumber",
    header: "Employee #",
    cell: ({ row }) => (
      <span className="font-mono text-sm">
        {row.original.employeeNumber}
      </span>
    ),
  },
  {
    accessorKey: "departmentName",
    header: "Department",
    cell: ({ row }) => row.original.departmentName ?? "—",
    enableSorting: false,
  },
  {
    accessorKey: "jobTitleName",
    header: "Job Title",
    cell: ({ row }) => row.original.jobTitleName ?? "—",
    enableSorting: false,
  },
  {
    accessorKey: "employmentStatus",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.employmentStatus;
      return (
        <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "hireDate",
    header: "Hire Date",
    cell: ({ row }) => {
      const date = row.original.hireDate;
      if (!date) return "—";
      return format(new Date(date), "MMM d, yyyy");
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const employee = row.original;
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/employees/${employee.id}`}>
                <Eye className="mr-2 h-4 w-4" />
                View
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/employees/${employee.id}/edit`}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    enableSorting: false,
  },
];
