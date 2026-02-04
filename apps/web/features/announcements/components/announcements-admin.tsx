"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Pin,
  Archive,
  Send,
  Trash2,
  Pencil,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Eye,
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
import {
  publishAnnouncement,
  archiveAnnouncement,
  deleteAnnouncement,
} from "../actions/announcements";
import {
  PRIORITY_LABELS,
  TARGET_LABELS,
  STATUS_LABELS,
} from "../schemas/announcements";

interface AnnouncementRow {
  id: string;
  title: string;
  targetAudience: string;
  priority: string;
  isPinned: boolean;
  status: string;
  publishAt: Date | string;
  expiresAt: Date | string | null;
  requiresAcknowledgment: boolean;
  createdAt: Date | string;
}

interface AnnouncementsAdminProps {
  announcements: AnnouncementRow[];
  total: number;
  currentPage: number;
  limit: number;
  currentStatus: string;
  currentSearch: string;
}

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  published: "bg-green-100 text-green-700",
  archived: "bg-gray-100 text-gray-500",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-slate-100 text-slate-700",
  normal: "bg-blue-100 text-blue-700",
  high: "bg-amber-100 text-amber-700",
  critical: "bg-red-100 text-red-700",
};

function formatDate(date: Date | string | null): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function AnnouncementsAdmin({
  announcements,
  total,
  currentPage,
  limit,
  currentStatus,
  currentSearch,
}: AnnouncementsAdminProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [searchValue, setSearchValue] = useState(currentSearch || "");
  const [confirmAction, setConfirmAction] = useState<{
    type: "publish" | "archive" | "delete";
    id: string;
    title: string;
  } | null>(null);
  const [actionPending, setActionPending] = useState(false);

  const totalPages = Math.ceil(total / limit);

  function navigateWithParams(params: Record<string, string | undefined>) {
    const newParams = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === "") {
        newParams.delete(key);
      } else {
        newParams.set(key, value);
      }
    }
    startTransition(() => {
      router.push(`/announcements?${newParams.toString()}`);
    });
  }

  function handleSearch() {
    navigateWithParams({ search: searchValue || undefined, page: undefined });
  }

  async function handleConfirmedAction() {
    if (!confirmAction) return;
    setActionPending(true);
    try {
      let result;
      switch (confirmAction.type) {
        case "publish":
          result = await publishAnnouncement({ id: confirmAction.id });
          break;
        case "archive":
          result = await archiveAnnouncement({ id: confirmAction.id });
          break;
        case "delete":
          result = await deleteAnnouncement({ id: confirmAction.id });
          break;
      }
      if (result?.success) {
        router.refresh();
      }
    } finally {
      setActionPending(false);
      setConfirmAction(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search announcements..."
              className="pl-8"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
          </div>
          <Select
            value={currentStatus || "all"}
            onValueChange={(value) =>
              navigateWithParams({
                status: value === "all" ? undefined : value,
                page: undefined,
              })
            }
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => router.push("/announcements/new")}>
          <Plus className="h-4 w-4 mr-1" />
          New Announcement
        </Button>
      </div>

      {/* Table */}
      {announcements.length === 0 ? (
        <div className="rounded-md border p-12 text-center text-muted-foreground">
          No announcements found.
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Published</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {announcements.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {a.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-primary shrink-0" />
                      )}
                      <span className="font-medium">{a.title}</span>
                      {a.requiresAcknowledgment && (
                        <Badge variant="outline" className="text-xs">
                          Ack
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={cn("text-xs", STATUS_COLORS[a.status])}
                    >
                      {STATUS_LABELS[a.status] ?? a.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={cn("text-xs", PRIORITY_COLORS[a.priority])}
                    >
                      {PRIORITY_LABELS[a.priority] ?? a.priority}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {TARGET_LABELS[a.targetAudience] ?? a.targetAudience}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(a.publishAt)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(a.expiresAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {a.status === "draft" && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Edit"
                            onClick={() =>
                              router.push(`/announcements/${a.id}/edit`)
                            }
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-green-600"
                            title="Publish"
                            onClick={() =>
                              setConfirmAction({
                                type: "publish",
                                id: a.id,
                                title: a.title,
                              })
                            }
                          >
                            <Send className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            title="Delete"
                            onClick={() =>
                              setConfirmAction({
                                type: "delete",
                                id: a.id,
                                title: a.title,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      {a.status === "published" && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Edit"
                            onClick={() =>
                              router.push(`/announcements/${a.id}/edit`)
                            }
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {a.requiresAcknowledgment && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="View Acknowledgments"
                              onClick={() =>
                                router.push(`/announcements/${a.id}/stats`)
                              }
                            >
                              <BarChart3 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Archive"
                            onClick={() =>
                              setConfirmAction({
                                type: "archive",
                                id: a.id,
                                title: a.title,
                              })
                            }
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      {a.status === "archived" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="View"
                          onClick={() =>
                            router.push(`/announcements/${a.id}/edit`)
                          }
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * limit + 1}–
            {Math.min(currentPage * limit, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || isPending}
              onClick={() =>
                navigateWithParams({ page: String(currentPage - 1) })
              }
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages || isPending}
              onClick={() =>
                navigateWithParams({ page: String(currentPage + 1) })
              }
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Confirm dialog */}
      <AlertDialog
        open={!!confirmAction}
        onOpenChange={() => setConfirmAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction?.type === "publish" && "Publish Announcement"}
              {confirmAction?.type === "archive" && "Archive Announcement"}
              {confirmAction?.type === "delete" && "Delete Announcement"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction?.type === "publish" &&
                `Are you sure you want to publish "${confirmAction.title}"? It will be visible to the targeted audience.`}
              {confirmAction?.type === "archive" &&
                `Are you sure you want to archive "${confirmAction.title}"? It will no longer be visible to employees.`}
              {confirmAction?.type === "delete" &&
                `Are you sure you want to delete "${confirmAction.title}"? This cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmedAction}
              disabled={actionPending}
              className={cn(
                confirmAction?.type === "delete" &&
                  "bg-destructive text-destructive-foreground hover:bg-destructive/90",
              )}
            >
              {actionPending
                ? "Processing..."
                : confirmAction?.type === "publish"
                  ? "Publish"
                  : confirmAction?.type === "archive"
                    ? "Archive"
                    : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
