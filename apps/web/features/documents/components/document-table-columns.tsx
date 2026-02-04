"use client";

import { type ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import {
  MoreHorizontal,
  Eye,
  Download,
  Archive,
  FileText,
  FileImage,
  FileSpreadsheet,
  File,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DocumentListRow } from "../types";

const statusVariants: Record<
  DocumentListRow["status"],
  "default" | "secondary" | "destructive" | "outline"
> = {
  active: "default",
  draft: "secondary",
  archived: "outline",
  expired: "destructive",
};

const statusLabels: Record<DocumentListRow["status"], string> = {
  active: "Active",
  draft: "Draft",
  archived: "Archived",
  expired: "Expired",
};

function getFileIcon(mimeType: string | null, fileType: string) {
  if (mimeType?.startsWith("image/")) {
    return <FileImage className="h-4 w-4 text-blue-500" />;
  }
  if (mimeType === "application/pdf" || fileType === "pdf") {
    return <FileText className="h-4 w-4 text-red-500" />;
  }
  if (
    mimeType?.includes("spreadsheet") ||
    mimeType?.includes("excel") ||
    fileType === "xlsx" ||
    fileType === "csv"
  ) {
    return <FileSpreadsheet className="h-4 w-4 text-green-500" />;
  }
  return <File className="h-4 w-4 text-muted-foreground" />;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

export const documentColumns: ColumnDef<DocumentListRow>[] = [
  {
    accessorKey: "title",
    header: "Document",
    cell: ({ row }) => {
      const { title, fileName, mimeType, fileType } = row.original;
      return (
        <div className="flex items-center gap-3">
          {getFileIcon(mimeType, fileType)}
          <div className="min-w-0">
            <div className="truncate font-medium">
              <Link
                href={`/documents/${row.original.id}`}
                className="hover:underline"
              >
                {title}
              </Link>
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {fileName}
            </div>
          </div>
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "categoryName",
    header: "Category",
    cell: ({ row }) => row.original.categoryName ?? "—",
    enableSorting: false,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status;
      return (
        <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "fileSize",
    header: "Size",
    cell: ({ row }) => formatFileSize(row.original.fileSize),
  },
  {
    accessorKey: "versionNumber",
    header: "Version",
    cell: ({ row }) => (
      <span className="font-mono text-sm">v{row.original.versionNumber}</span>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => {
      const date = row.original.createdAt;
      if (!date) return "—";
      return format(new Date(date), "MMM d, yyyy");
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const doc = row.original;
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
              <Link href={`/documents/${doc.id}`}>
                <Eye className="mr-2 h-4 w-4" />
                View
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/documents/${doc.id}#download`}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Link>
            </DropdownMenuItem>
            {doc.status === "active" && (
              <DropdownMenuItem asChild>
                <Link href={`/documents/${doc.id}#archive`}>
                  <Archive className="mr-2 h-4 w-4" />
                  Archive
                </Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    enableSorting: false,
  },
];
