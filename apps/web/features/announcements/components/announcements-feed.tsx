"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Pin,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { acknowledgeAnnouncement } from "../actions/announcements";
import { PRIORITY_LABELS } from "../schemas/announcements";

interface AnnouncementEntry {
  id: string;
  title: string;
  content: string;
  priority: string;
  isPinned: boolean;
  publishAt: Date | string;
  requiresAcknowledgment: boolean;
  isAcknowledged: boolean;
}

interface AnnouncementsFeedProps {
  announcements: AnnouncementEntry[];
  total: number;
  currentPage: number;
  limit: number;
  currentFilter: string;
}

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-slate-100 text-slate-700",
  normal: "bg-blue-100 text-blue-700",
  high: "bg-amber-100 text-amber-700",
  critical: "bg-red-100 text-red-700",
};

const PRIORITY_ICONS: Record<string, React.ReactNode> = {
  high: <AlertTriangle className="h-3 w-3" />,
  critical: <AlertCircle className="h-3 w-3" />,
};

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function AnnouncementsFeed({
  announcements,
  total,
  currentPage,
  limit,
  currentFilter,
}: AnnouncementsFeedProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);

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
      router.push(`/portal/announcements?${newParams.toString()}`);
    });
  }

  async function handleAcknowledge(announcementId: string) {
    setAcknowledgingId(announcementId);
    try {
      const result = await acknowledgeAnnouncement({ announcementId });
      if (result.success) {
        router.refresh();
      }
    } finally {
      setAcknowledgingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select
          value={currentFilter || "all"}
          onValueChange={(value) =>
            navigateWithParams({
              filter: value === "all" ? undefined : value,
              page: undefined,
            })
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Announcements</SelectItem>
            <SelectItem value="unread">Unread Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Announcements list */}
      {announcements.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No announcements to show.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {announcements.map((announcement) => (
            <Card
              key={announcement.id}
              className={cn(
                "transition-colors",
                announcement.isPinned && "border-primary/30 bg-primary/5",
                announcement.requiresAcknowledgment &&
                  !announcement.isAcknowledged &&
                  "border-amber-200",
              )}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {announcement.isPinned && (
                      <Pin className="h-4 w-4 text-primary shrink-0" />
                    )}
                    <CardTitle className="text-base">
                      {announcement.title}
                    </CardTitle>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-xs",
                        PRIORITY_COLORS[announcement.priority],
                      )}
                    >
                      {PRIORITY_ICONS[announcement.priority]}
                      {PRIORITY_LABELS[announcement.priority] ??
                        announcement.priority}
                    </Badge>
                    {announcement.isAcknowledged && (
                      <Badge
                        variant="outline"
                        className="text-xs text-green-600 border-green-200"
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Acknowledged
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatDate(announcement.publishAt)}
                </p>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none text-sm whitespace-pre-wrap">
                  {announcement.content}
                </div>
                {announcement.requiresAcknowledgment &&
                  !announcement.isAcknowledged && (
                    <div className="mt-4 pt-3 border-t">
                      <Button
                        size="sm"
                        onClick={() => handleAcknowledge(announcement.id)}
                        disabled={acknowledgingId === announcement.id}
                      >
                        {acknowledgingId === announcement.id
                          ? "Acknowledging..."
                          : "Acknowledge"}
                      </Button>
                      <span className="ml-2 text-xs text-muted-foreground">
                        This announcement requires your acknowledgment.
                      </span>
                    </div>
                  )}
              </CardContent>
            </Card>
          ))}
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
    </div>
  );
}
