"use client";

import { useState, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  createTaskTemplateSchema,
  type CreateTaskTemplateInput,
  onboardingPhaseValues,
  taskCategoryValues,
  assignmentTypeValues,
} from "../schemas/onboarding";
import { createTaskTemplate, updateTaskTemplate, deleteTaskTemplate, reorderTaskTemplates } from "../actions/manage-task-templates";
import type { InferSelectModel } from "drizzle-orm";

type TaskTemplate = {
  id: string;
  templateId: string;
  title: string;
  description: string | null;
  phase: string;
  category: string;
  assignmentType: string;
  assignedToUserId: string | null;
  sortOrder: number;
  dueDaysAfterStart: number | null;
  isMandatory: boolean;
  requiresDocumentUpload: boolean;
};

type TemplateData = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  departmentName: string | null;
  isActive: boolean;
  taskTemplates: TaskTemplate[];
};

interface TemplateBuilderProps {
  template: TemplateData;
  employees: Array<{ id: string; name: string }>;
}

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

const ASSIGNMENT_LABELS: Record<string, string> = {
  specific_user: "Specific User",
  manager: "Manager",
  hr_contact: "HR Contact",
  buddy: "Buddy",
  employee: "Employee",
};

function SortableTask({
  task,
  onEdit,
  onDelete,
}: {
  task: TaskTemplate;
  onEdit: (task: TaskTemplate) => void;
  onDelete: (task: TaskTemplate) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-md border bg-background p-3"
    >
      <button {...attributes} {...listeners} className="cursor-grab touch-none">
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{task.title}</span>
          {task.isMandatory && (
            <Badge variant="outline" className="text-xs">
              Required
            </Badge>
          )}
          <Badge variant="secondary" className="text-xs">
            {CATEGORY_LABELS[task.category] ?? task.category}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {ASSIGNMENT_LABELS[task.assignmentType] ?? task.assignmentType}
          </Badge>
        </div>
        {task.description && (
          <p className="mt-0.5 text-xs text-muted-foreground truncate">
            {task.description}
          </p>
        )}
        {task.dueDaysAfterStart && (
          <p className="text-xs text-muted-foreground">
            Due: {task.dueDaysAfterStart} days after start
          </p>
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(task)}>
          <Pencil className="h-3 w-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onDelete(task)}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

export function TemplateBuilder({ template, employees }: TemplateBuilderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editTask, setEditTask] = useState<TaskTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskTemplate | null>(null);
  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(
    new Set(onboardingPhaseValues),
  );

  // Group tasks by phase
  const tasksByPhase: Record<string, TaskTemplate[]> = {};
  for (const phase of onboardingPhaseValues) {
    const phaseTasks = template.taskTemplates
      .filter((t) => t.phase === phase)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (phaseTasks.length > 0 || true) {
      // Show all phases even if empty
      tasksByPhase[phase] = phaseTasks;
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = useCallback(
    (phase: string) => (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const phaseTasks = tasksByPhase[phase] ?? [];
      const oldIndex = phaseTasks.findIndex((t) => t.id === active.id);
      const newIndex = phaseTasks.findIndex((t) => t.id === over.id);

      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(phaseTasks, oldIndex, newIndex);
      const taskIds = reordered.map((t) => t.id);

      startTransition(async () => {
        await reorderTaskTemplates({
          templateId: template.id,
          taskIds,
        });
        router.refresh();
      });
    },
    [tasksByPhase, template.id, router],
  );

  const togglePhase = (phase: string) => {
    setExpandedPhases((prev) => {
      const next = new Set(prev);
      if (next.has(phase)) {
        next.delete(phase);
      } else {
        next.add(phase);
      }
      return next;
    });
  };

  const handleAddTask = (phase: string) => {
    setEditTask(null);
    // Pre-set the phase in the form
    taskForm.reset({
      templateId: template.id,
      title: "",
      description: "",
      phase: phase as (typeof onboardingPhaseValues)[number],
      category: "other",
      assignmentType: "hr_contact",
      assignedToUserId: null,
      sortOrder: (tasksByPhase[phase]?.length ?? 0),
      dueDaysAfterStart: null,
      isMandatory: true,
      requiresDocumentUpload: false,
    });
    setTaskFormOpen(true);
  };

  const handleEditTask = (task: TaskTemplate) => {
    setEditTask(task);
    taskForm.reset({
      templateId: template.id,
      title: task.title,
      description: task.description ?? "",
      phase: task.phase as (typeof onboardingPhaseValues)[number],
      category: task.category as (typeof taskCategoryValues)[number],
      assignmentType: task.assignmentType as (typeof assignmentTypeValues)[number],
      assignedToUserId: task.assignedToUserId,
      sortOrder: task.sortOrder,
      dueDaysAfterStart: task.dueDaysAfterStart,
      isMandatory: task.isMandatory,
      requiresDocumentUpload: task.requiresDocumentUpload,
    });
    setTaskFormOpen(true);
  };

  const handleDeleteTask = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deleteTaskTemplate({ id: deleteTarget.id });
      setDeleteTarget(null);
      router.refresh();
    });
  };

  const taskForm = useForm<CreateTaskTemplateInput>({
    resolver: zodResolver(createTaskTemplateSchema),
    defaultValues: {
      templateId: template.id,
      title: "",
      description: "",
      phase: "first_week",
      category: "other",
      assignmentType: "hr_contact",
      assignedToUserId: null,
      sortOrder: 0,
      dueDaysAfterStart: null,
      isMandatory: true,
      requiresDocumentUpload: false,
    },
  });

  const onTaskSubmit = (data: CreateTaskTemplateInput) => {
    startTransition(async () => {
      const result = editTask
        ? await updateTaskTemplate({ ...data, id: editTask.id })
        : await createTaskTemplate(data);

      if (result.success) {
        setTaskFormOpen(false);
        setEditTask(null);
        router.refresh();
      } else if (result.error) {
        taskForm.setError("root", { message: result.error });
      }
    });
  };

  const watchAssignmentType = taskForm.watch("assignmentType");

  return (
    <div className="space-y-6">
      {/* Template Info */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>{template.name}</CardTitle>
              <CardDescription>
                {template.code}
                {template.departmentName && ` — ${template.departmentName}`}
              </CardDescription>
            </div>
            <Badge variant={template.isActive ? "default" : "outline"}>
              {template.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          {template.description && (
            <p className="text-sm text-muted-foreground mt-2">
              {template.description}
            </p>
          )}
        </CardHeader>
      </Card>

      {/* Task Templates by Phase */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            Task Templates ({template.taskTemplates.length})
          </h2>
        </div>

        {onboardingPhaseValues.map((phase) => {
          const tasks = tasksByPhase[phase] ?? [];
          const isExpanded = expandedPhases.has(phase);

          return (
            <Card key={phase}>
              <CardHeader
                className="cursor-pointer hover:bg-muted/50 pb-3"
                onClick={() => togglePhase(phase)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    <CardTitle className="text-base">
                      {PHASE_LABELS[phase]}
                    </CardTitle>
                    <Badge variant="secondary">{tasks.length} tasks</Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddTask(phase);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Task
                  </Button>
                </div>
              </CardHeader>
              {isExpanded && (
                <CardContent className="pt-0">
                  {tasks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No tasks in this phase. Click &quot;Add Task&quot; to create one.
                    </p>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEnd(phase)}
                    >
                      <SortableContext
                        items={tasks.map((t) => t.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="space-y-2">
                          {tasks.map((task) => (
                            <SortableTask
                              key={task.id}
                              task={task}
                              onEdit={handleEditTask}
                              onDelete={setDeleteTarget}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Task Form Dialog */}
      <Dialog open={taskFormOpen} onOpenChange={(open) => {
        setTaskFormOpen(open);
        if (!open) setEditTask(null);
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editTask ? "Edit Task" : "Add Task"}
            </DialogTitle>
          </DialogHeader>

          <Form {...taskForm}>
            <form onSubmit={taskForm.handleSubmit(onTaskSubmit)} className="space-y-4">
              {taskForm.formState.errors.root && (
                <p className="text-sm text-destructive">
                  {taskForm.formState.errors.root.message}
                </p>
              )}

              <FormField
                control={taskForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Complete tax forms" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={taskForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Task description..." {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={taskForm.control}
                  name="phase"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phase</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {onboardingPhaseValues.map((p) => (
                            <SelectItem key={p} value={p}>
                              {PHASE_LABELS[p]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={taskForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {taskCategoryValues.map((c) => (
                            <SelectItem key={c} value={c}>
                              {CATEGORY_LABELS[c]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={taskForm.control}
                  name="assignmentType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assigned To</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {assignmentTypeValues.map((a) => (
                            <SelectItem key={a} value={a}>
                              {ASSIGNMENT_LABELS[a]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {watchAssignmentType === "specific_user" && (
                  <FormField
                    control={taskForm.control}
                    name="assignedToUserId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>User</FormLabel>
                        <Select
                          value={field.value ?? ""}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select user" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {employees.map((emp) => (
                              <SelectItem key={emp.id} value={emp.id}>
                                {emp.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <FormField
                control={taskForm.control}
                name="dueDaysAfterStart"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due (days after onboarding start)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        placeholder="e.g. 3"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value ? Number(e.target.value) : null)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-center gap-6">
                <FormField
                  control={taskForm.control}
                  name="isMandatory"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="!mt-0">Mandatory</FormLabel>
                    </FormItem>
                  )}
                />

                <FormField
                  control={taskForm.control}
                  name="requiresDocumentUpload"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="!mt-0">Requires Document</FormLabel>
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTaskFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : editTask ? "Update Task" : "Add Task"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.title}&quot;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTask}
              disabled={isPending}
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
