"use client";

import { useState, useTransition, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCheck,
  Archive,
  Trash2,
  Filter,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  archiveNotification,
  archiveAllRead,
  deleteNotification,
} from "../actions/notifications";
import {
  NOTIFICATION_TYPE_LABELS,
  NOTIFICATION_TYPE_CATEGORIES,
  notificationTypeValues,
} from "../schemas/notifications";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string | null;
  actionUrl: string | null;
  priority: string;
  isRead: boolean;
  isArchived: boolean;
  createdAt: Date;
  entityType: string | null;
  entityId: string | null;
};

type FilterState = {
  readFilter: "all" | "unread" | "read";
  typeFilter: string;
  showArchived: boolean;
};

function timeAgo(date: Date | string): string {
  const now = new Date();
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString();
}

function priorityBadge(priority: string) {
  switch (priority) {
    case "urgent":
      return <Badge variant="destructive">Urgent</Badge>;
    case "high":
      return (
        <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">
          High
        </Badge>
      );
    default:
      return null;
  }
}

export function NotificationCenter() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [notificationsList, setNotificationsList] = useState<Notification[]>(
    [],
  );
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    readFilter: "all",
    typeFilter: "all",
    showArchived: false,
  });

  const PAGE_SIZE = 20;

  const loadNotifications = useCallback(
    (offset = 0, append = false) => {
      startTransition(async () => {
        const result = await listNotifications({
          limit: PAGE_SIZE,
          offset,
          unreadOnly: filters.readFilter === "unread",
          type:
            filters.typeFilter !== "all"
              ? (filters.typeFilter as (typeof notificationTypeValues)[number])
              : undefined,
          archived: filters.showArchived,
        });
        if (result.success && result.data) {
          const data = result.data.data as Notification[];
          // Client-side filter for "read" since API only supports "unreadOnly"
          const filtered =
            filters.readFilter === "read"
              ? data.filter((n) => n.isRead)
              : data;
          setNotificationsList((prev) =>
            append ? [...prev, ...filtered] : filtered,
          );
          setUnreadCount(result.data.unreadCount);
          setTotal(result.data.pagination.total);
          setHasMore(result.data.pagination.hasMore);
          setLoaded(true);
        }
      });
    },
    [filters],
  );

  useEffect(() => {
    setPage(0);
    loadNotifications(0);
  }, [loadNotifications]);

  const handleLoadMore = () => {
    const nextOffset = (page + 1) * PAGE_SIZE;
    setPage((p) => p + 1);
    loadNotifications(nextOffset, true);
  };

  const handleMarkRead = (id: string) => {
    startTransition(async () => {
      await markNotificationRead({ id });
      setNotificationsList((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    });
  };

  const handleMarkAllRead = () => {
    startTransition(async () => {
      await markAllNotificationsRead({});
      setNotificationsList((prev) =>
        prev.map((n) => ({ ...n, isRead: true })),
      );
      setUnreadCount(0);
    });
  };

  const handleArchive = (id: string) => {
    startTransition(async () => {
      await archiveNotification({ id });
      setNotificationsList((prev) => prev.filter((n) => n.id !== id));
      setTotal((prev) => prev - 1);
    });
  };

  const handleArchiveAllRead = () => {
    startTransition(async () => {
      const result = await archiveAllRead({});
      if (result.success) {
        setNotificationsList((prev) => prev.filter((n) => !n.isRead));
        loadNotifications(0);
      }
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deleteNotification({ id });
      setNotificationsList((prev) => prev.filter((n) => n.id !== id));
      setTotal((prev) => prev - 1);
    });
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      handleMarkRead(notification.id);
    }
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  };

  // Build type filter options from categories
  const typeOptions: { value: string; label: string }[] = [
    { value: "all", label: "All Types" },
  ];
  for (const [, category] of Object.entries(NOTIFICATION_TYPE_CATEGORIES)) {
    for (const type of category.types) {
      typeOptions.push({
        value: type,
        label: NOTIFICATION_TYPE_LABELS[type] ?? type,
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}`
              : "All caught up"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={isPending}
            >
              <CheckCheck className="mr-2 h-4 w-4" />
              Mark all read
            </Button>
          )}
          {!filters.showArchived && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleArchiveAllRead}
              disabled={isPending}
            >
              <Archive className="mr-2 h-4 w-4" />
              Archive read
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Filter:</span>
            </div>
            <Select
              value={filters.readFilter}
              onValueChange={(v) =>
                setFilters((f) => ({
                  ...f,
                  readFilter: v as FilterState["readFilter"],
                }))
              }
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="unread">Unread</SelectItem>
                <SelectItem value="read">Read</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.typeFilter}
              onValueChange={(v) =>
                setFilters((f) => ({ ...f, typeFilter: v }))
              }
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {typeOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant={filters.showArchived ? "secondary" : "outline"}
              size="sm"
              onClick={() =>
                setFilters((f) => ({ ...f, showArchived: !f.showArchived }))
              }
            >
              <Archive className="mr-2 h-4 w-4" />
              {filters.showArchived ? "Showing Archived" : "Show Archived"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Notification List */}
      <Card>
        <CardContent className="p-0">
          {!loaded ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : notificationsList.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center gap-2">
              <Bell className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {filters.showArchived
                  ? "No archived notifications"
                  : "No notifications"}
              </p>
            </div>
          ) : (
            <div>
              {notificationsList.map((notification, index) => (
                <div key={notification.id}>
                  {index > 0 && <Separator />}
                  <div
                    className={`flex items-start gap-4 px-6 py-4 cursor-pointer hover:bg-muted/50 transition-colors ${
                      !notification.isRead ? "bg-muted/30" : ""
                    }`}
                    onClick={() => handleNotificationClick(notification)}
                  >
                    {/* Unread indicator */}
                    <div className="mt-1.5 w-2 flex-shrink-0">
                      {!notification.isRead && (
                        <span className="block h-2 w-2 rounded-full bg-primary" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">
                          {notification.title}
                        </span>
                        {priorityBadge(notification.priority)}
                      </div>
                      {notification.message && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {notification.message}
                        </p>
                      )}
                      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="outline" className="text-[10px]">
                          {NOTIFICATION_TYPE_LABELS[notification.type] ??
                            notification.type}
                        </Badge>
                        <span>{timeAgo(notification.createdAt)}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!notification.isRead && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Mark as read"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkRead(notification.id);
                          }}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                      {!notification.isArchived && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Archive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleArchive(notification.id);
                          }}
                        >
                          <Archive className="h-4 w-4" />
                        </Button>
                      )}
                      {filters.showArchived && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          title="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(notification.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Load more */}
              {hasMore && (
                <>
                  <Separator />
                  <div className="flex justify-center p-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLoadMore}
                      disabled={isPending}
                    >
                      {isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : null}
                      Load more
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        Showing {notificationsList.length} of {total} notifications
      </p>
    </div>
  );
}
