"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Eye, FileOutput } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { generateFromTemplate } from "../actions/document-templates";
import type { TemplateDetailData } from "../types";

interface Category {
  id: string;
  name: string;
}

interface Employee {
  id: string;
  name: string;
}

interface GenerateDocumentFormProps {
  template: TemplateDetailData;
  categories: Category[];
  employees: Employee[];
}

export function GenerateDocumentForm({
  template,
  categories,
  employees,
}: GenerateDocumentFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const placeholders = (template.placeholders ?? []) as Array<{
    key: string;
    label: string;
    type: string;
  }>;

  // Placeholder values
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(placeholders.map((p) => [p.key, ""])),
  );
  const [title, setTitle] = useState(
    `${template.name} — ${new Date().toLocaleDateString()}`,
  );
  const [categoryId, setCategoryId] = useState(template.categoryId ?? "");
  const [ownerEmployeeId, setOwnerEmployeeId] = useState("");

  function updateValue(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function getPreviewHtml(): string {
    let preview = template.content;
    for (const ph of placeholders) {
      const regex = new RegExp(`\\{\\{\\s*${ph.key}\\s*\\}\\}`, "g");
      const val = values[ph.key];
      preview = preview.replace(
        regex,
        val
          ? `<span style="background:#dcfce7;padding:2px 4px;border-radius:2px;font-weight:600">${val}</span>`
          : `<span style="background:#fecaca;padding:2px 4px;border-radius:2px;font-weight:600">[${ph.label}]</span>`,
      );
    }
    return preview;
  }

  function getInputType(type: string): string {
    switch (type) {
      case "date":
        return "date";
      case "number":
        return "number";
      case "email":
        return "email";
      default:
        return "text";
    }
  }

  async function handleGenerate() {
    if (!title.trim()) {
      setError("Document title is required");
      return;
    }

    // Check if all placeholders have values
    const missing = placeholders.filter((p) => !values[p.key]?.trim());
    if (missing.length > 0) {
      setError(
        `Please fill in: ${missing.map((p) => p.label).join(", ")}`,
      );
      return;
    }

    setError(null);

    startTransition(async () => {
      const result = await generateFromTemplate({
        templateId: template.id,
        placeholderValues: values,
        title: title.trim(),
        categoryId: categoryId || null,
        ownerEmployeeId: ownerEmployeeId || null,
      });

      if (!result.success) {
        setError(result.error ?? "Failed to generate document");
      } else {
        router.push(`/documents/${result.data?.documentId}`);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Generate Document
          </h1>
          <p className="text-muted-foreground">
            Fill in the placeholders for &ldquo;{template.name}&rdquo; to
            generate a PDF document
          </p>
        </div>
        <Button variant="outline" onClick={() => setShowPreview(true)}>
          <Eye className="mr-2 h-4 w-4" />
          Preview
        </Button>
      </div>

      {/* Document metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Document Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="title">Document Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title for the generated document"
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
              <Label htmlFor="ownerEmployeeId">Owner</Label>
              <Select
                value={ownerEmployeeId}
                onValueChange={setOwnerEmployeeId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select owner" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Placeholder values */}
      {placeholders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Placeholder Values</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {placeholders.map((ph) => (
                <div key={ph.key}>
                  <Label htmlFor={`ph-${ph.key}`}>{ph.label} *</Label>
                  <Input
                    id={`ph-${ph.key}`}
                    type={getInputType(ph.type)}
                    value={values[ph.key] ?? ""}
                    onChange={(e) => updateValue(ph.key, e.target.value)}
                    placeholder={ph.label}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={handleGenerate} disabled={isPending}>
          {isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <FileOutput className="mr-2 h-4 w-4" />
          )}
          Generate PDF
        </Button>
        <Button variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>

      {/* Preview dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Document Preview</DialogTitle>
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
