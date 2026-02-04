"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Trash2,
  Pencil,
  Star,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { deleteResource } from "../actions/resources";
import {
  CATEGORY_LABELS,
  VISIBILITY_LABELS,
  resourceCategoryValues,
} from "../schemas/resources";

interface ResourceRow {
  id: string;
  title: string;
  description: string | null;
  url: string | null;
  category: string;
  visibility: string;
  displayOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: Date | string;
}

interface ResourcesAdminProps {
  resources: ResourceRow[];
  total: number;
  currentPage: number;
  limit: number;
  currentCategory: string;
  currentSearch: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  policy: "bg-blue-100 text-blue-700",
  benefit: "bg-pink-100 text-pink-700",
  form: "bg-green-100 text-green-700",
  training: "bg-purple-100 text-purple-700",
  tool: "bg-orange-100 text-orange-700",
  contact: "bg-cyan-100 text-cyan-700",
  other: "bg-gray-100 text-gray-700",
};

export function ResourcesAdmin({
  resources,
  total,
  currentPage,
  limit,
  currentCategory,
  currentSearch,
}: ResourcesAdminProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(currentSearch);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const totalPages = Math.ceil(total / limit);

  function navigate(params: Record<string, string>) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    router.push(`/resources?${sp.toString()}`);
  }

  function handleSearch() {
    navigate({
      search,
      category: currentCategory,
      page: "1",
    });
  }

  function handleCategoryChange(value: string) {
    navigate({
      search: currentSearch,
      category: value === "all" ? "" : value,
      page: "1",
    });
  }

  function handlePageChange(page: number) {
    navigate({
      search: currentSearch,
      category: currentCategory,
      page: page.toString(),
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteResource({ id });
      setDeleteTarget(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search resources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="w-[250px] pl-8"
            />
          </div>
          <Select
            value={currentCategory || "all"}
            onValueChange={handleCategoryChange}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {resourceCategoryValues.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => router.push("/resources/new")}>
          <Plus className="mr-1 h-4 w-4" />
          New Resource
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Visibility</TableHead>
              <TableHead className="text-center">Order</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resources.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No resources found
                </TableCell>
              </TableRow>
            )}
            {resources.map((resource) => (
              <TableRow key={resource.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {resource.isFeatured && (
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    )}
                    <div>
                      <span className="font-medium">{resource.title}</span>
                      {resource.url && (
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-1 inline-flex items-center text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-xs",
                      CATEGORY_COLORS[resource.category],
                    )}
                  >
                    {CATEGORY_LABELS[resource.category] ?? resource.category}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {VISIBILITY_LABELS[resource.visibility] ?? resource.visibility}
                </TableCell>
                <TableCell className="text-center text-sm">
                  {resource.displayOrder}
                </TableCell>
                <TableCell className="text-center">
                  <Badge
                    variant={resource.isActive ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {resource.isActive ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() =>
                        router.push(`/resources/${resource.id}/edit`)
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(resource.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * limit + 1}–
            {Math.min(currentPage * limit, total)} of {total}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Resource</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this resource? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={() => deleteTarget && handleDelete(deleteTarget)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
