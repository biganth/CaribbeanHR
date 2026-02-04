"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Eye } from "lucide-react";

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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { TiptapEditor } from "./tiptap-editor";
import { createTemplate, updateTemplate } from "../actions/document-templates";
import {
  documentTemplateStatusValues,
  TEMPLATE_STATUS_LABELS,
  type PlaceholderDef,
} from "../schemas/document-template";
import type { TemplateDetailData } from "../types";

interface Category {
  id: string;
  name: string;
}

interface TemplateFormProps {
  template?: TemplateDetailData;
  categories: Category[];
}

const COMMON_PLACEHOLDERS: PlaceholderDef[] = [
  { key: "employee_name", label: "Employee Name", type: "text" },
  { key: "employee_email", label: "Employee Email", type: "email" },
  { key: "department", label: "Department", type: "text" },
  { key: "job_title", label: "Job Title", type: "text" },
  { key: "hire_date", label: "Hire Date", type: "date" },
  { key: "manager_name", label: "Manager Name", type: "text" },
  { key: "company_name", label: "Company Name", type: "text" },
  { key: "date", label: "Current Date", type: "date" },
];

export function TemplateForm({ template, categories }: TemplateFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Form state
  const [name, setName] = useState(template?.name ?? "");
  const [description, setDescription] = useState(template?.description ?? "");
  const [content, setContent] = useState(template?.content ?? "");
  const [placeholders, setPlaceholders] = useState<PlaceholderDef[]>(
    (template?.placeholders as PlaceholderDef[]) ?? [],
  );
  const [categoryId, setCategoryId] = useState(template?.categoryId ?? "");
  const [status, setStatus] = useState(template?.status ?? "draft");

  // New placeholder form
  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newType, setNewType] = useState<PlaceholderDef["type"]>("text");

  function addPlaceholder(ph?: PlaceholderDef) {
    const toAdd = ph ?? {
      key: newKey.trim().toLowerCase().replace(/\s+/g, "_"),
      label: newLabel.trim(),
      type: newType,
    };

    if (!toAdd.key || !toAdd.label) return;
    if (placeholders.some((p) => p.key === toAdd.key)) return;

    setPlaceholders([...placeholders, toAdd]);
    setNewKey("");
    setNewLabel("");
    setNewType("text");
  }

  function removePlaceholder(key: string) {
    setPlaceholders(placeholders.filter((p) => p.key !== key));
  }

  function insertPlaceholderIntoContent(key: string) {
    // Appending to content - the tiptap editor's onChange will handle it.
    // For a more seamless UX, we insert at cursor via the editor ref.
    // Since we don't have direct editor ref here, we'll use a simple approach:
    // The user can copy the tag from the list and paste it.
    // We'll set it in clipboard.
    navigator.clipboard.writeText(`{{${key}}}`);
  }

  function getPreviewHtml(): string {
    let preview = content;
    for (const ph of placeholders) {
      const regex = new RegExp(`\\{\\{\\s*${ph.key}\\s*\\}\\}`, "g");
      preview = preview.replace(
        regex,
        `<span style="background:#fef3c7;padding:2px 4px;border-radius:2px;font-weight:600">[${ph.label}]</span>`,
      );
    }
    return preview;
  }

  async function handleSubmit() {
    if (!name.trim()) {
      setError("Template name is required");
      return;
    }
    if (!content.trim()) {
      setError("Template content is required");
      return;
    }

    setError(null);

    startTransition(async () => {
      const result = template
        ? await updateTemplate({
            id: template.id,
            name: name.trim(),
            description: description || null,
            content,
            placeholders: placeholders.length > 0 ? placeholders : null,
            categoryId: categoryId || null,
            status: status as "draft" | "active" | "archived",
          })
        : await createTemplate({
            name: name.trim(),
            description: description || undefined,
            content,
            placeholders: placeholders.length > 0 ? placeholders : undefined,
            categoryId: categoryId || undefined,
            status: status as "draft" | "active" | "archived",
          });

      if (!result.success) {
        setError(result.error ?? "Failed to save template");
      } else {
        router.push("/documents/templates");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {template ? "Edit Template" : "New Template"}
          </h1>
          <p className="text-muted-foreground">
            {template
              ? "Update the document template"
              : "Create a new document template with placeholders"}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowPreview(true)}
          disabled={!content}
        >
          <Eye className="mr-2 h-4 w-4" />
          Preview
        </Button>
      </div>

      {/* Name and metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Template Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Offer Letter, NDA, Employment Contract"
            />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the purpose of this template"
              rows={2}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="categoryId">Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {documentTemplateStatusValues.map((s) => (
                    <SelectItem key={s} value={s}>
                      {TEMPLATE_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Placeholders */}
      <Card>
        <CardHeader>
          <CardTitle>Placeholders</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Define placeholders that will be filled in when generating a document.
            Click a placeholder tag to copy it to your clipboard, then paste it in the editor.
          </p>

          {/* Existing placeholders */}
          {placeholders.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {placeholders.map((ph) => (
                <div
                  key={ph.key}
                  className="flex items-center gap-1 rounded-md border bg-muted/50 px-2 py-1 text-sm"
                >
                  <button
                    type="button"
                    className="font-mono text-xs hover:text-primary"
                    onClick={() => insertPlaceholderIntoContent(ph.key)}
                    title="Click to copy tag"
                  >
                    {"{{"}
                    {ph.key}
                    {"}}"}
                  </button>
                  <span className="text-muted-foreground">({ph.label})</span>
                  <button
                    type="button"
                    className="ml-1 text-muted-foreground hover:text-destructive"
                    onClick={() => removePlaceholder(ph.key)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Common placeholders quick-add */}
          <div>
            <Label className="text-xs text-muted-foreground">
              Quick add common placeholders
            </Label>
            <div className="mt-1 flex flex-wrap gap-1">
              {COMMON_PLACEHOLDERS.filter(
                (cp) => !placeholders.some((p) => p.key === cp.key),
              ).map((cp) => (
                <Badge
                  key={cp.key}
                  variant="outline"
                  className="cursor-pointer hover:bg-muted"
                  onClick={() => addPlaceholder(cp)}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  {cp.label}
                </Badge>
              ))}
            </div>
          </div>

          {/* Custom placeholder */}
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Label htmlFor="newKey" className="text-xs">
                Key
              </Label>
              <Input
                id="newKey"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="e.g. start_date"
                className="h-8 text-sm"
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="newLabel" className="text-xs">
                Label
              </Label>
              <Input
                id="newLabel"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Start Date"
                className="h-8 text-sm"
              />
            </div>
            <div className="w-24">
              <Label htmlFor="newType" className="text-xs">
                Type
              </Label>
              <Select
                value={newType}
                onValueChange={(v) =>
                  setNewType(v as PlaceholderDef["type"])
                }
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => addPlaceholder()}
              disabled={!newKey.trim() || !newLabel.trim()}
            >
              <Plus className="mr-1 h-3 w-3" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Content editor */}
      <Card>
        <CardHeader>
          <CardTitle>Content</CardTitle>
        </CardHeader>
        <CardContent>
          <TiptapEditor
            content={content}
            onChange={setContent}
            placeholder="Write your template content here. Use {{placeholder_key}} to insert placeholders."
          />
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={handleSubmit} disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {template ? "Save Changes" : "Create Template"}
        </Button>
        <Button variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>

      {/* Preview dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Template Preview</DialogTitle>
          </DialogHeader>
          <div
            className="prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: getPreviewHtml() }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
