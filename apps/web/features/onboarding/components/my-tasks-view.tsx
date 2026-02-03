"use client";

import { useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateTaskStatus } from "../actions/update-task-status";

type MyTask = {
  id: string;
  sessionId: string;
  title: string;
  description: string | null;
  phase: string;
  category: string;
  status: string;
  dueDate: string | null;
  isMandatory: boolean;
  employeeFirstName: string;
  employeeLastName: string;
  sessionStatus: string;
};

interface MyTasksViewProps {
  listData: MyTask[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

const PHASE_LABELS: Record<string, string> = {
  pre_boarding: "Pre-Boarding",
  day_one: "Day One",
  first_week: "First Week",
  first_month: "First Month",
  ongoing: "Ongoing",
};

const CATEGORY_LABELS: Record<string, string> = {
  paperwork: "Paperwork",
  system_access: "System Access",
  training: "Training",
  introduction: "Introduction",
  equipment: "Equipment",
  compliance: "Compliance",
  other: "Other",
};

export function MyTasksView({ listData, pagination }: MyTasksViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const handleStatusFilter = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set("status", value);
      } else {
        params.delete("status");
      }
      params.delete("offset");
      router.push(`/onboarding/my-tasks?${params.toString()}`);
    },
    [router, searchParams],
  );

  const handleComplete = useCallback(
    (taskId: string) => {
      startTransition(async () => {
        await updateTaskStatus({ id: taskId, status: "completed" });
        router.refresh();
      });
    },
    [router],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Select
          value={searchParams.get("status") ?? "all"}
          onValueChange={handleStatusFilter}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {listData.length === 0 ? (
        <div className="flex h-32 items-center justify-center rounded-md border border-dashed">
          <p className="text-muted-foreground">No tasks assigned to you.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {listData.map((task) => {
            const isOverdue =
              task.dueDate &&
              new Date(task.dueDate) < new Date() &&
              task.status !== "completed" &&
              task.status !== "skipped";

            return (
              <Card key={task.id}>
                <CardContent className="flex items-center gap-4 py-4">
                  <div className="flex-shrink-0">
                    {task.status === "completed" ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : isOverdue ? (
                      <AlertCircle className="h-5 w-5 text-red-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{task.title}</span>
                      {task.isMandatory && (
                        <Badge variant="outline" className="text-xs">
                          Required
                        </Badge>
                      )}
                      <Badge variant="secondary" className="text-xs">
                        {CATEGORY_LABELS[task.category] ?? task.category}
                      </Badge>
                      {isOverdue && (
                        <Badge variant="destructive" className="text-xs">
                          Overdue
                        </Badge>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {task.employeeFirstName} {task.employeeLastName}
                      </span>
                      <span>{PHASE_LABELS[task.phase] ?? task.phase}</span>
                      {task.dueDate && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Due: {task.dueDate}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/onboarding/sessions/${task.sessionId}`}>
                        View
                      </Link>
                    </Button>
                    {task.status !== "completed" &&
                      task.status !== "skipped" && (
                        <Button
                          size="sm"
                          onClick={() => handleComplete(task.id)}
                          disabled={isPending}
                        >
                          Complete
                        </Button>
                      )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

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
              disabled={pagination.offset === 0}
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.set(
                  "offset",
                  String(Math.max(0, pagination.offset - pagination.limit)),
                );
                router.push(`/onboarding/my-tasks?${params.toString()}`);
              }}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasMore}
              onClick={() => {
                const params = new URLSearchParams(searchParams.toString());
                params.set(
                  "offset",
                  String(pagination.offset + pagination.limit),
                );
                router.push(`/onboarding/my-tasks?${params.toString()}`);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
