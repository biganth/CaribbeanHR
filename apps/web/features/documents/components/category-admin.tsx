"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Folder,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import type { CategoryTreeNode } from "../actions/document-categories";
import {
  createDocumentCategory,
  updateDocumentCategory,
  deleteDocumentCategory,
} from "../actions/document-categories";
import {
  documentCategoryVisibilityValues,
  CATEGORY_VISIBILITY_LABELS,
} from "../schemas/document-category";

interface CategoryAdminProps {
  categories: CategoryTreeNode[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const visibilityVariants: Record<string, "default" | "secondary" | "outline"> = {
  all_employees: "default",
  managers: "secondary",
  hr_only: "outline",
  admin_only: "outline",
};

function CategoryTreeRow({
  node,
  depth,
  onEdit,
  onDelete,
  onAddChild,
}: {
  node: CategoryTreeNode;
  depth: number;
  onEdit: (node: CategoryTreeNode) => void;
  onDelete: (node: CategoryTreeNode) => void;
  onAddChild: (parentId: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-2 hover:bg-accent",
          !node.isActive && "opacity-50",
        )}
        style={{ paddingLeft: `${depth * 24 + 8}px` }}
      >
        {hasChildren ? (
          <button
            className="shrink-0 rounded p-0.5 hover:bg-accent-foreground/10"
            onClick={() => setExpanded(!expanded)}
          >
            <ChevronRight
              className={cn(
                "h-4 w-4 transition-transform",
                expanded && "rotate-90",
              )}
            />
          </button>
        ) : (
          <span className="w-5" />
        )}
        <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 text-sm font-medium">{node.name}</span>
        <Badge variant={visibilityVariants[node.visibility]} className="text-xs">
          {CATEGORY_VISIBILITY_LABELS[node.visibility]}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {node.documentCount} docs
        </span>
        {!node.isActive && (
          <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
        )}
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onAddChild(node.id)}
            title="Add subcategory"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onEdit(node)}
            title="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onDelete(node)}
            title="Delete"
            disabled={node.documentCount > 0 || hasChildren}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {hasChildren &&
        expanded &&
        node.children.map((child) => (
          <CategoryTreeRow
            key={child.id}
            node={child}
            depth={depth + 1}
            onEdit={onEdit}
            onDelete={onDelete}
            onAddChild={onAddChild}
          />
        ))}
    </>
  );
}

interface CategoryFormState {
  name: string;
  description: string;
  slug: string;
  parentId: string | null;
  visibility: string;
  sortOrder: number;
  isActive: boolean;
}

export function CategoryAdmin({ categories }: CategoryAdminProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingNode, setDeletingNode] = useState<CategoryTreeNode | null>(
    null,
  );

  const [form, setForm] = useState<CategoryFormState>({
    name: "",
    description: "",
    slug: "",
    parentId: null,
    visibility: "all_employees",
    sortOrder: 0,
    isActive: true,
  });

  function openCreate(parentId?: string) {
    setEditingId(null);
    setForm({
      name: "",
      description: "",
      slug: "",
      parentId: parentId ?? null,
      visibility: "all_employees",
      sortOrder: 0,
      isActive: true,
    });
    setError(null);
    setDialogOpen(true);
  }

  function openEdit(node: CategoryTreeNode) {
    setEditingId(node.id);
    setForm({
      name: node.name,
      description: node.description ?? "",
      slug: node.slug,
      parentId: node.parentId,
      visibility: node.visibility,
      sortOrder: node.sortOrder,
      isActive: node.isActive,
    });
    setError(null);
    setDialogOpen(true);
  }

  function openDelete(node: CategoryTreeNode) {
    setDeletingNode(node);
    setDeleteDialogOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setError("Name is required");
      return;
    }

    const slug = form.slug.trim() || slugify(form.name);

    startTransition(async () => {
      setError(null);

      if (editingId) {
        const result = await updateDocumentCategory({
          id: editingId,
          name: form.name.trim(),
          description: form.description || null,
          slug,
          parentId: form.parentId,
          visibility: form.visibility as (typeof documentCategoryVisibilityValues)[number],
          sortOrder: form.sortOrder,
          isActive: form.isActive,
        });
        if (!result.success) {
          setError(result.error ?? "Failed to update category");
          return;
        }
      } else {
        const result = await createDocumentCategory({
          name: form.name.trim(),
          description: form.description || null,
          slug,
          parentId: form.parentId,
          visibility: form.visibility as (typeof documentCategoryVisibilityValues)[number],
          sortOrder: form.sortOrder,
        });
        if (!result.success) {
          setError(result.error ?? "Failed to create category");
          return;
        }
      }

      setDialogOpen(false);
      router.refresh();
    });
  }

  async function handleDelete() {
    if (!deletingNode) return;

    startTransition(async () => {
      const result = await deleteDocumentCategory({ id: deletingNode.id });
      if (!result.success) {
        setError(result.error ?? "Failed to delete category");
      } else {
        setDeleteDialogOpen(false);
        setDeletingNode(null);
        router.refresh();
      }
    });
  }

  // Flatten for parent dropdown
  const flatOptions: { id: string; name: string; depth: number }[] = [];
  function flatten(
    nodes: CategoryTreeNode[],
    depth: number,
    prefix: string,
  ) {
    for (const node of nodes) {
      if (node.id !== editingId) {
        flatOptions.push({
          id: node.id,
          name: prefix ? `${prefix} / ${node.name}` : node.name,
          depth,
        });
        flatten(node.children, depth + 1, prefix ? `${prefix} / ${node.name}` : node.name);
      }
    }
  }
  flatten(categories, 0, "");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Document Categories
          </h1>
          <p className="text-muted-foreground">
            Manage the category hierarchy for organizing documents
          </p>
        </div>
        <Button onClick={() => openCreate()}>
          <Plus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
      </div>

      {categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
          <Folder className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">No categories yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first document category to get started.
          </p>
          <Button className="mt-4" onClick={() => openCreate()}>
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </div>
      ) : (
        <div className="rounded-md border">
          {categories.map((cat) => (
            <CategoryTreeRow
              key={cat.id}
              node={cat}
              depth={0}
              onEdit={openEdit}
              onDelete={openDelete}
              onAddChild={(parentId) => openCreate(parentId)}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Category" : "New Category"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update category details"
                : "Create a new document category"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="cat-name">Name *</Label>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(e) => {
                  setForm((f) => ({
                    ...f,
                    name: e.target.value,
                    slug: f.slug || slugify(e.target.value),
                  }));
                }}
                placeholder="Category name"
              />
            </div>

            <div>
              <Label htmlFor="cat-slug">Slug</Label>
              <Input
                id="cat-slug"
                value={form.slug}
                onChange={(e) =>
                  setForm((f) => ({ ...f, slug: e.target.value }))
                }
                placeholder="Auto-generated from name"
              />
            </div>

            <div>
              <Label htmlFor="cat-description">Description</Label>
              <Textarea
                id="cat-description"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Optional description"
                rows={2}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Parent Category</Label>
                <Select
                  value={form.parentId ?? "none"}
                  onValueChange={(v) =>
                    setForm((f) => ({
                      ...f,
                      parentId: v === "none" ? null : v,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None (top-level)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (top-level)</SelectItem>
                    {flatOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        {opt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Visibility</Label>
                <Select
                  value={form.visibility}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, visibility: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {documentCategoryVisibilityValues.map((v) => (
                      <SelectItem key={v} value={v}>
                        {CATEGORY_VISIBILITY_LABELS[v]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="cat-sort">Sort Order</Label>
                <Input
                  id="cat-sort"
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      sortOrder: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              {editingId && (
                <div className="flex items-end">
                  <Button
                    variant={form.isActive ? "outline" : "default"}
                    className="w-full"
                    onClick={() =>
                      setForm((f) => ({ ...f, isActive: !f.isActive }))
                    }
                  >
                    {form.isActive ? (
                      <>
                        <Eye className="mr-2 h-4 w-4" />
                        Active
                      </>
                    ) : (
                      <>
                        <EyeOff className="mr-2 h-4 w-4" />
                        Inactive
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {editingId ? "Save Changes" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deletingNode?.name}
              &rdquo;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setError(null);
              }}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
