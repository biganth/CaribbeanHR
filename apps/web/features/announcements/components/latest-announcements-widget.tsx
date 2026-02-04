"use client";

import Link from "next/link";
import { Megaphone, Pin, ArrowRight, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface WidgetAnnouncement {
  id: string;
  title: string;
  content: string;
  priority: string;
  isPinned: boolean;
  publishAt: Date | string;
  requiresAcknowledgment: boolean;
  isAcknowledged: boolean;
}

interface LatestAnnouncementsWidgetProps {
  announcements: WidgetAnnouncement[];
}

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-amber-100 text-amber-700",
  critical: "bg-red-100 text-red-700",
};

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function LatestAnnouncementsWidget({
  announcements,
}: LatestAnnouncementsWidgetProps) {
  if (announcements.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Megaphone className="h-4 w-4" />
          Announcements
        </CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/portal/announcements">
            View all
            <ArrowRight className="h-3 w-3 ml-1" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {announcements.map((a) => (
          <div
            key={a.id}
            className={cn(
              "flex items-start gap-3 rounded-md p-2 -mx-2",
              a.requiresAcknowledgment && !a.isAcknowledged && "bg-amber-50",
            )}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                {a.isPinned && (
                  <Pin className="h-3 w-3 text-primary shrink-0" />
                )}
                <p className="text-sm font-medium truncate">{a.title}</p>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {a.content}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {a.priority in PRIORITY_COLORS && (
                <Badge
                  variant="secondary"
                  className={cn("text-[10px] px-1.5", PRIORITY_COLORS[a.priority])}
                >
                  {a.priority}
                </Badge>
              )}
              {a.isAcknowledged && (
                <CheckCircle className="h-3.5 w-3.5 text-green-500" />
              )}
              <span className="text-[10px] text-muted-foreground">
                {formatDate(a.publishAt)}
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
