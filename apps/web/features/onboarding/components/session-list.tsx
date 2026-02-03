"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Calendar, User, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SessionListRow } from "../actions/list-sessions";

interface SessionListProps {
  data: SessionListRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

const STATUS_COLORS: Record<string, string> = {
  not_started: "outline",
  in_progress: "default",
  completed: "secondary",
  cancelled: "destructive",
  on_hold: "outline",
};

const STATUS_LABELS: Record<string, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
  on_hold: "On Hold",
};

export function SessionList({ data, pagination }: SessionListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentPage = Math.floor(pagination.offset / pagination.limit) + 1;

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("offset", String((page - 1) * pagination.limit));
    router.push(`/onboarding?${params.toString()}`);
  };

  if (data.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-md border border-dashed">
        <p className="text-muted-foreground">No onboarding sessions found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.map((session) => {
          const isOverdue =
            session.expectedEndDate &&
            new Date(session.expectedEndDate) < new Date() &&
            session.status === "in_progress";

          return (
            <Card key={session.id} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">
                      <Link
                        href={`/onboarding/sessions/${session.id}`}
                        className="hover:underline"
                      >
                        {session.employeeFirstName} {session.employeeLastName}
                      </Link>
                    </CardTitle>
                    <CardDescription>{session.templateName}</CardDescription>
                  </div>
                  <Badge
                    variant={
                      (STATUS_COLORS[session.status] as "default" | "secondary" | "destructive" | "outline") ?? "outline"
                    }
                  >
                    {STATUS_LABELS[session.status] ?? session.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">
                      {session.completedTasks}/{session.totalTasks} tasks
                    </span>
                  </div>
                  <Progress value={session.progressPercentage} className="h-2" />
                </div>

                <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>Started: {session.startDate}</span>
                  </div>
                  {session.expectedEndDate && (
                    <div className="flex items-center gap-1">
                      <Clock className={`h-3 w-3 ${isOverdue ? "text-destructive" : ""}`} />
                      <span className={isOverdue ? "text-destructive font-medium" : ""}>
                        {isOverdue ? "Overdue: " : "Expected: "}
                        {session.expectedEndDate}
                      </span>
                    </div>
                  )}
                  {session.buddyName && (
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      <span>Buddy: {session.buddyName}</span>
                    </div>
                  )}
                </div>

                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href={`/onboarding/sessions/${session.id}`}>
                    View Details
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {pagination.total > pagination.limit && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {pagination.offset + 1}–
            {Math.min(pagination.offset + pagination.limit, pagination.total)} of{" "}
            {pagination.total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage + 1)}
              disabled={!pagination.hasMore}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
