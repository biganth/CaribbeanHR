"use client";

import { useState, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Clock,
  SkipForward,
  AlertCircle,
  User,
  FileText,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import { updateTaskStatus } from "../actions/update-task-status";
import { addChecklistItem } from "../actions/manage-checklist";
import { toggleChecklistItem } from "../actions/manage-checklist";
import { deleteChecklistItem } from "../actions/manage-checklist";

type SessionData = {
  id: string;
  employeeId: string;
  employeeFirstName: string;
  employeeLastName: string;
  templateName: string;
  startDate: string;
  expectedEndDate: string | null;
  completedDate: string | null;
  status: string;
  totalTasks: number;
  completedTasks: number;
  progressPercentage: number;
  hrContactName: string | null;
  buddyName: string | null;
  notes: string | null;
  tasks: Array<{
    id: string;
    title: string;
    description: string | null;
    phase: string;
    category: string;
    assignmentType: string;
    assignedToId: string | null;
    assigneeName: string | null;
    status: string;
    completedAt: string | null;
    dueDate: string | null;
    isMandatory: boolean;
    requiresDocumentUpload: boolean;
    notes: string | null;
  }>;
  documents: Array<{
    id: string;
    taskId: string;
    fileName: string;
    fileType: string | null;
    fileSize: number | null;
    createdAt: string;
  }>;
  checklistItems: Array<{
    id: string;
    label: string;
    isCompleted: boolean;
    completedAt: string | null;
    sortOrder: number;
  }>;
};

interface SessionDetailProps {
  session: SessionData;
}

const PHASE_ORDER = ["pre_boarding", "day_one", "first_week", "first_month", "ongoing"];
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

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Circle className="h-4 w-4 text-muted-foreground" />,
  in_progress: <Clock className="h-4 w-4 text-blue-500" />,
  completed: <CheckCircle2 className="h-4 w-4 text-green-500" />,
  skipped: <SkipForward className="h-4 w-4 text-yellow-500" />,
  blocked: <AlertCircle className="h-4 w-4 text-red-500" />,
};

export function SessionDetail({ session }: SessionDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [skipDialogTask, setSkipDialogTask] = useState<string | null>(null);
  const [skipReason, setSkipReason] = useState("");
  const [newChecklistLabel, setNewChecklistLabel] = useState("");

  // Group tasks by phase
  const tasksByPhase = PHASE_ORDER.reduce(
    (acc, phase) => {
      const phaseTasks = session.tasks.filter((t) => t.phase === phase);
      if (phaseTasks.length > 0) {
        acc[phase] = phaseTasks;
      }
      return acc;
    },
    {} as Record<string, typeof session.tasks>,
  );

  const handleStatusChange = useCallback(
    (taskId: string, status: string, skippedReason?: string) => {
      startTransition(async () => {
        await updateTaskStatus({
          id: taskId,
          status: status as "pending" | "in_progress" | "completed" | "skipped" | "blocked",
          skippedReason: skippedReason || null,
        });
        router.refresh();
      });
    },
    [router],
  );

  const handleSkipConfirm = () => {
    if (skipDialogTask) {
      handleStatusChange(skipDialogTask, "skipped", skipReason);
      setSkipDialogTask(null);
      setSkipReason("");
    }
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistLabel.trim()) return;
    startTransition(async () => {
      await addChecklistItem({
        sessionId: session.id,
        label: newChecklistLabel.trim(),
        sortOrder: session.checklistItems.length,
      });
      setNewChecklistLabel("");
      router.refresh();
    });
  };

  const handleToggleChecklist = (id: string, isCompleted: boolean) => {
    startTransition(async () => {
      await toggleChecklistItem({ id, isCompleted });
      router.refresh();
    });
  };

  const handleDeleteChecklist = (id: string) => {
    startTransition(async () => {
      await deleteChecklistItem({ id });
      router.refresh();
    });
  };

  const getDocumentsForTask = (taskId: string) =>
    session.documents.filter((d) => d.taskId === taskId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {session.employeeFirstName} {session.employeeLastName}
          </h1>
          <p className="text-muted-foreground">
            {session.templateName} — Started {session.startDate}
          </p>
        </div>
        <Badge
          variant={
            session.status === "completed"
              ? "secondary"
              : session.status === "in_progress"
                ? "default"
                : "outline"
          }
          className="text-sm"
        >
          {session.status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
        </Badge>
      </div>

      {/* Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Progress</span>
            <span className="text-sm text-muted-foreground">
              {session.completedTasks}/{session.totalTasks} tasks ({session.progressPercentage}%)
            </span>
          </div>
          <Progress value={session.progressPercentage} className="h-3" />

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            {session.hrContactName && (
              <div>
                <span className="text-muted-foreground">HR Contact</span>
                <p className="font-medium">{session.hrContactName}</p>
              </div>
            )}
            {session.buddyName && (
              <div>
                <span className="text-muted-foreground">Buddy</span>
                <p className="font-medium">{session.buddyName}</p>
              </div>
            )}
            {session.expectedEndDate && (
              <div>
                <span className="text-muted-foreground">Expected End</span>
                <p className="font-medium">{session.expectedEndDate}</p>
              </div>
            )}
            {session.completedDate && (
              <div>
                <span className="text-muted-foreground">Completed</span>
                <p className="font-medium">{session.completedDate}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tasks by Phase */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Tasks</h2>
        {PHASE_ORDER.map((phase) => {
          const tasks = tasksByPhase[phase];
          if (!tasks) return null;

          const completedCount = tasks.filter(
            (t) => t.status === "completed" || t.status === "skipped",
          ).length;

          return (
            <Collapsible key={phase} defaultOpen>
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-muted/50">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">
                        {PHASE_LABELS[phase] ?? phase}
                      </CardTitle>
                      <span className="text-sm text-muted-foreground">
                        {completedCount}/{tasks.length}
                      </span>
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    <div className="divide-y">
                      {tasks.map((task) => {
                        const docs = getDocumentsForTask(task.id);
                        const isOverdue =
                          task.dueDate &&
                          new Date(task.dueDate) < new Date() &&
                          task.status !== "completed" &&
                          task.status !== "skipped";

                        return (
                          <div key={task.id} className="flex items-start gap-3 py-3">
                            <div className="mt-0.5">
                              {STATUS_ICONS[task.status]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`font-medium ${
                                    task.status === "completed"
                                      ? "line-through text-muted-foreground"
                                      : ""
                                  }`}
                                >
                                  {task.title}
                                </span>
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
                              {task.description && (
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {task.description}
                                </p>
                              )}
                              <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                                {task.assigneeName && (
                                  <span className="flex items-center gap-1">
                                    <User className="h-3 w-3" />
                                    {task.assigneeName}
                                  </span>
                                )}
                                {task.dueDate && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    Due: {task.dueDate}
                                  </span>
                                )}
                                {task.requiresDocumentUpload && (
                                  <span className="flex items-center gap-1">
                                    <FileText className="h-3 w-3" />
                                    {docs.length} doc(s)
                                  </span>
                                )}
                              </div>
                            </div>
                            {/* Actions */}
                            {session.status === "in_progress" &&
                              task.status !== "completed" &&
                              task.status !== "skipped" && (
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      handleStatusChange(task.id, "completed")
                                    }
                                    disabled={isPending}
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                  </Button>
                                  {!task.isMandatory && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setSkipDialogTask(task.id)}
                                      disabled={isPending}
                                    >
                                      <SkipForward className="h-4 w-4" />
                                    </Button>
                                  )}
                                </div>
                              )}
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          );
        })}
      </div>

      {/* Checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick Checklist</CardTitle>
          <CardDescription>Lightweight items that don&apos;t need formal tracking.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {session.checklistItems.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <Checkbox
                checked={item.isCompleted}
                onCheckedChange={(checked) =>
                  handleToggleChecklist(item.id, !!checked)
                }
                disabled={isPending}
              />
              <span
                className={
                  item.isCompleted
                    ? "flex-1 line-through text-muted-foreground"
                    : "flex-1"
                }
              >
                {item.label}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => handleDeleteChecklist(item.id)}
                disabled={isPending}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <Input
              placeholder="Add checklist item..."
              value={newChecklistLabel}
              onChange={(e) => setNewChecklistLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddChecklistItem();
              }}
              className="flex-1"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddChecklistItem}
              disabled={isPending || !newChecklistLabel.trim()}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Skip Reason Dialog */}
      <Dialog
        open={!!skipDialogTask}
        onOpenChange={(open) => {
          if (!open) {
            setSkipDialogTask(null);
            setSkipReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Skip Task</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Reason for skipping (optional)..."
            value={skipReason}
            onChange={(e) => setSkipReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSkipDialogTask(null)}>
              Cancel
            </Button>
            <Button onClick={handleSkipConfirm} disabled={isPending}>
              Skip Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
