"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createResource, updateResource } from "../actions/resources";
import {
  resourceCategoryValues,
  resourceVisibilityValues,
  CATEGORY_LABELS,
  VISIBILITY_LABELS,
} from "../schemas/resources";

interface Department {
  id: string;
  name: string;
}

interface ResourceFormProps {
  mode: "create" | "edit";
  departments: Department[];
  roles: { value: string; label: string }[];
  initialData?: {
    id: string;
    title: string;
    description: string | null;
    url: string | null;
    category: string;
    icon: string | null;
    visibility: string;
    visibleToDepartments: string[] | null;
    visibleToRoles: string[] | null;
    displayOrder: number;
    isFeatured: boolean;
    isActive: boolean;
  };
}

export function ResourceForm({
  mode,
  departments,
  roles,
  initialData,
}: ResourceFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [url, setUrl] = useState(initialData?.url ?? "");
  const [category, setCategory] = useState(initialData?.category ?? "policy");
  const [icon, setIcon] = useState(initialData?.icon ?? "");
  const [visibility, setVisibility] = useState(initialData?.visibility ?? "all");
  const [selectedDepts, setSelectedDepts] = useState<string[]>(
    initialData?.visibleToDepartments ?? [],
  );
  const [selectedRoles, setSelectedRoles] = useState<string[]>(
    initialData?.visibleToRoles ?? [],
  );
  const [displayOrder, setDisplayOrder] = useState(
    initialData?.displayOrder ?? 0,
  );
  const [isFeatured, setIsFeatured] = useState(
    initialData?.isFeatured ?? false,
  );
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);

  function toggleDept(deptId: string) {
    setSelectedDepts((prev) =>
      prev.includes(deptId)
        ? prev.filter((id) => id !== deptId)
        : [...prev, deptId],
    );
  }

  function toggleRole(role: string) {
    setSelectedRoles((prev) =>
      prev.includes(role)
        ? prev.filter((r) => r !== role)
        : [...prev, role],
    );
  }

  function handleSubmit() {
    setError(null);

    startTransition(async () => {
      const payload = {
        title,
        description: description || null,
        url: url || null,
        category: category as (typeof resourceCategoryValues)[number],
        icon: icon || null,
        visibility: visibility as (typeof resourceVisibilityValues)[number],
        visibleToDepartments: selectedDepts,
        visibleToRoles: selectedRoles,
        displayOrder,
        isFeatured,
        isActive,
      };

      const result =
        mode === "create"
          ? await createResource(payload)
          : await updateResource({ id: initialData!.id, ...payload });

      if (!result.success) {
        setError(result.error ?? "An error occurred");
        return;
      }

      router.push("/resources");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/resources")}
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Button>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Main fields */}
        <Card>
          <CardHeader>
            <CardTitle>Resource Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Employee Handbook"
                maxLength={255}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of this resource"
                rows={3}
                maxLength={1000}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="url">URL</Label>
              <Input
                id="url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {resourceCategoryValues.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="icon">Icon (Lucide icon name or emoji)</Label>
              <Input
                id="icon"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="e.g. FileText or an emoji"
                maxLength={100}
              />
            </div>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Display & Visibility</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="displayOrder">Display Order</Label>
              <Input
                id="displayOrder"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10) || 0)}
              />
              <p className="text-xs text-muted-foreground">
                Lower numbers appear first
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Featured</Label>
                <p className="text-xs text-muted-foreground">
                  Highlight this resource at the top
                </p>
              </div>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Active</Label>
                <p className="text-xs text-muted-foreground">
                  Visible to employees in the portal
                </p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <div className="space-y-2">
              <Label>Visibility</Label>
              <Select value={visibility} onValueChange={setVisibility}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {resourceVisibilityValues.map((vis) => (
                    <SelectItem key={vis} value={vis}>
                      {VISIBILITY_LABELS[vis]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {visibility === "department" && (
              <div className="space-y-2">
                <Label>Target Departments</Label>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                  {departments.map((dept) => (
                    <label
                      key={dept.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-accent"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDepts.includes(dept.id)}
                        onChange={() => toggleDept(dept.id)}
                        className="h-4 w-4 rounded border-gray-300"
                      />
                      <span className="text-sm">{dept.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {visibility === "role" && (
              <div className="space-y-2">
                <Label>Target Roles</Label>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                  {roles.map((role) => (
                    <label
                      key={role.value}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-accent"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRoles.includes(role.value)}
                        onChange={() => toggleRole(role.value)}
                        className="h-4 w-4 rounded border-gray-300"
                      />
                      <span className="text-sm">{role.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Submit */}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => router.push("/resources")}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isPending}>
          <Save className="mr-1 h-4 w-4" />
          {isPending
            ? "Saving..."
            : mode === "create"
              ? "Create Resource"
              : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
