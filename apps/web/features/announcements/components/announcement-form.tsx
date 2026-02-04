"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Send, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import {
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
} from "../actions/announcements";
import {
  announcementTargetValues,
  announcementPriorityValues,
  TARGET_LABELS,
  PRIORITY_LABELS,
} from "../schemas/announcements";

interface Department {
  id: string;
  name: string;
}

interface Location {
  id: string;
  name: string;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  employeeNumber: string | null;
}

interface AnnouncementFormProps {
  mode: "create" | "edit";
  departments: Department[];
  locations: Location[];
  employees: Employee[];
  initialData?: {
    id: string;
    title: string;
    content: string;
    targetAudience: string;
    targetDepartmentIds: string[] | null;
    targetLocationIds: string[] | null;
    targetEmployeeIds: string[] | null;
    priority: string;
    isPinned: boolean;
    showOnDashboard: boolean;
    publishAt: Date | string;
    expiresAt: Date | string | null;
    requiresAcknowledgment: boolean;
    status: string;
  };
}

function formatDateForInput(date: Date | string | null): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().slice(0, 16);
}

export function AnnouncementForm({
  mode,
  departments,
  locations,
  employees,
  initialData,
}: AnnouncementFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showPreview, setShowPreview] = useState(false);
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [content, setContent] = useState(initialData?.content ?? "");
  const [targetAudience, setTargetAudience] = useState(
    initialData?.targetAudience ?? "all",
  );
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>(
    initialData?.targetDepartmentIds ?? [],
  );
  const [selectedLocations, setSelectedLocations] = useState<string[]>(
    initialData?.targetLocationIds ?? [],
  );
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>(
    initialData?.targetEmployeeIds ?? [],
  );
  const [priority, setPriority] = useState(initialData?.priority ?? "normal");
  const [isPinned, setIsPinned] = useState(initialData?.isPinned ?? false);
  const [showOnDashboard, setShowOnDashboard] = useState(
    initialData?.showOnDashboard ?? true,
  );
  const [publishAt, setPublishAt] = useState(
    formatDateForInput(initialData?.publishAt ?? null),
  );
  const [expiresAt, setExpiresAt] = useState(
    formatDateForInput(initialData?.expiresAt ?? null),
  );
  const [requiresAcknowledgment, setRequiresAcknowledgment] = useState(
    initialData?.requiresAcknowledgment ?? false,
  );

  const isArchived = initialData?.status === "archived";

  function toggleSelection(
    list: string[],
    setList: (v: string[]) => void,
    id: string,
  ) {
    if (list.includes(id)) {
      setList(list.filter((i) => i !== id));
    } else {
      setList([...list, id]);
    }
  }

  async function handleSave() {
    setError(null);

    const payload = {
      title,
      content,
      targetAudience: targetAudience as (typeof announcementTargetValues)[number],
      targetDepartmentIds: selectedDepartments,
      targetLocationIds: selectedLocations,
      targetEmployeeIds: selectedEmployees,
      priority: priority as (typeof announcementPriorityValues)[number],
      isPinned,
      showOnDashboard,
      publishAt: publishAt ? new Date(publishAt).toISOString() : undefined,
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      requiresAcknowledgment,
    };

    let result;
    if (mode === "create") {
      result = await createAnnouncement(payload);
    } else if (initialData) {
      result = await updateAnnouncement({ id: initialData.id, ...payload });
    }

    if (result?.success) {
      startTransition(() => {
        router.push("/announcements");
        router.refresh();
      });
    } else {
      setError(result?.error ?? "Failed to save announcement");
    }
  }

  async function handlePublish() {
    if (!initialData?.id) return;
    setError(null);

    // Save first, then publish
    const saveResult = await updateAnnouncement({
      id: initialData.id,
      title,
      content,
      targetAudience: targetAudience as (typeof announcementTargetValues)[number],
      targetDepartmentIds: selectedDepartments,
      targetLocationIds: selectedLocations,
      targetEmployeeIds: selectedEmployees,
      priority: priority as (typeof announcementPriorityValues)[number],
      isPinned,
      showOnDashboard,
      publishAt: publishAt ? new Date(publishAt).toISOString() : undefined,
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      requiresAcknowledgment,
    });

    if (!saveResult?.success) {
      setError(saveResult?.error ?? "Failed to save announcement");
      return;
    }

    const publishResult = await publishAnnouncement({ id: initialData.id });
    if (publishResult?.success) {
      startTransition(() => {
        router.push("/announcements");
        router.refresh();
      });
    } else {
      setError(publishResult?.error ?? "Failed to publish announcement");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/announcements")}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPreview(!showPreview)}
          >
            {showPreview ? (
              <EyeOff className="h-4 w-4 mr-1" />
            ) : (
              <Eye className="h-4 w-4 mr-1" />
            )}
            {showPreview ? "Edit" : "Preview"}
          </Button>
          {!isArchived && (
            <>
              <Button
                variant="outline"
                onClick={handleSave}
                disabled={isPending || !title || !content}
              >
                <Save className="h-4 w-4 mr-1" />
                Save Draft
              </Button>
              {mode === "edit" && initialData?.status === "draft" && (
                <Button
                  onClick={() => setShowPublishDialog(true)}
                  disabled={isPending || !title || !content}
                >
                  <Send className="h-4 w-4 mr-1" />
                  Publish
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {showPreview ? (
        /* Preview mode */
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              {isPinned && (
                <Badge variant="secondary" className="text-xs">
                  Pinned
                </Badge>
              )}
              <Badge variant="secondary" className="text-xs">
                {PRIORITY_LABELS[priority] ?? priority}
              </Badge>
            </div>
            <CardTitle>{title || "Untitled"}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {publishAt
                ? new Date(publishAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Not scheduled"}
            </p>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none whitespace-pre-wrap">
              {content || "No content"}
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Edit mode */
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Content</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Announcement title"
                    disabled={isArchived}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="content">
                    Content{" "}
                    <span className="text-xs text-muted-foreground">
                      (Markdown supported)
                    </span>
                  </Label>
                  <Textarea
                    id="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write your announcement content here..."
                    rows={12}
                    disabled={isArchived}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Targeting */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Target Audience</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Who should see this?</Label>
                  <Select
                    value={targetAudience}
                    onValueChange={setTargetAudience}
                    disabled={isArchived}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {announcementTargetValues.map((t) => (
                        <SelectItem key={t} value={t}>
                          {TARGET_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {targetAudience === "department" && (
                  <div className="space-y-2">
                    <Label>Departments</Label>
                    <div className="flex flex-wrap gap-2 rounded-md border p-3 max-h-48 overflow-y-auto">
                      {departments.map((dept) => (
                        <Badge
                          key={dept.id}
                          variant={
                            selectedDepartments.includes(dept.id)
                              ? "default"
                              : "outline"
                          }
                          className="cursor-pointer"
                          onClick={() =>
                            !isArchived &&
                            toggleSelection(
                              selectedDepartments,
                              setSelectedDepartments,
                              dept.id,
                            )
                          }
                        >
                          {dept.name}
                        </Badge>
                      ))}
                      {departments.length === 0 && (
                        <span className="text-sm text-muted-foreground">
                          No departments available
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {targetAudience === "location" && (
                  <div className="space-y-2">
                    <Label>Locations</Label>
                    <div className="flex flex-wrap gap-2 rounded-md border p-3 max-h-48 overflow-y-auto">
                      {locations.map((loc) => (
                        <Badge
                          key={loc.id}
                          variant={
                            selectedLocations.includes(loc.id)
                              ? "default"
                              : "outline"
                          }
                          className="cursor-pointer"
                          onClick={() =>
                            !isArchived &&
                            toggleSelection(
                              selectedLocations,
                              setSelectedLocations,
                              loc.id,
                            )
                          }
                        >
                          {loc.name}
                        </Badge>
                      ))}
                      {locations.length === 0 && (
                        <span className="text-sm text-muted-foreground">
                          No locations available
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {targetAudience === "specific" && (
                  <div className="space-y-2">
                    <Label>Employees</Label>
                    <div className="flex flex-wrap gap-2 rounded-md border p-3 max-h-48 overflow-y-auto">
                      {employees.map((emp) => (
                        <Badge
                          key={emp.id}
                          variant={
                            selectedEmployees.includes(emp.id)
                              ? "default"
                              : "outline"
                          }
                          className="cursor-pointer"
                          onClick={() =>
                            !isArchived &&
                            toggleSelection(
                              selectedEmployees,
                              setSelectedEmployees,
                              emp.id,
                            )
                          }
                        >
                          {emp.firstName} {emp.lastName}
                          {emp.employeeNumber && ` (${emp.employeeNumber})`}
                        </Badge>
                      ))}
                      {employees.length === 0 && (
                        <span className="text-sm text-muted-foreground">
                          No employees available
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar settings */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={priority}
                    onValueChange={setPriority}
                    disabled={isArchived}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {announcementPriorityValues.map((p) => (
                        <SelectItem key={p} value={p}>
                          {PRIORITY_LABELS[p]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="pinned">Pin to top</Label>
                  <Switch
                    id="pinned"
                    checked={isPinned}
                    onCheckedChange={setIsPinned}
                    disabled={isArchived}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="dashboard">Show on dashboard</Label>
                  <Switch
                    id="dashboard"
                    checked={showOnDashboard}
                    onCheckedChange={setShowOnDashboard}
                    disabled={isArchived}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="ack">Requires acknowledgment</Label>
                  <Switch
                    id="ack"
                    checked={requiresAcknowledgment}
                    onCheckedChange={setRequiresAcknowledgment}
                    disabled={isArchived}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Scheduling</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="publishAt">Publish at</Label>
                  <Input
                    id="publishAt"
                    type="datetime-local"
                    value={publishAt}
                    onChange={(e) => setPublishAt(e.target.value)}
                    disabled={isArchived}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiresAt">
                    Expires at{" "}
                    <span className="text-xs text-muted-foreground">
                      (optional)
                    </span>
                  </Label>
                  <Input
                    id="expiresAt"
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    disabled={isArchived}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Publish confirmation dialog */}
      <AlertDialog open={showPublishDialog} onOpenChange={setShowPublishDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish Announcement</AlertDialogTitle>
            <AlertDialogDescription>
              This will make the announcement visible to the targeted audience.
              Are you sure you want to publish?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePublish}>
              Publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
