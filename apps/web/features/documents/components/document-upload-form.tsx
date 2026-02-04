"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, X, FileText, Loader2 } from "lucide-react";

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
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { uploadDocument } from "../actions/documents";
import {
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
  documentStatusValues,
  DOCUMENT_STATUS_LABELS,
} from "../schemas/document";

interface Category {
  id: string;
  name: string;
}

interface Employee {
  id: string;
  name: string;
}

interface DocumentUploadFormProps {
  categories: Category[];
  employees: Employee[];
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

export function DocumentUploadForm({
  categories,
  employees,
}: DocumentUploadFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [ownerEmployeeId, setOwnerEmployeeId] = useState<string>("");
  const [status, setStatus] = useState<string>("draft");
  const [tagsInput, setTagsInput] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(
    (f: File) => {
      if (f.size > MAX_FILE_SIZE) {
        setError(`File exceeds maximum size of ${MAX_FILE_SIZE / 1_048_576}MB`);
        return;
      }
      if (
        f.type &&
        !ALLOWED_MIME_TYPES.includes(
          f.type as (typeof ALLOWED_MIME_TYPES)[number],
        )
      ) {
        setError(`File type "${f.type}" is not allowed`);
        return;
      }
      setError(null);
      setFile(f);
      if (!title) {
        // Auto-fill title from filename (remove extension)
        const name = f.name.replace(/\.[^.]+$/, "").replace(/[_-]/g, " ");
        setTitle(name);
      }
    },
    [title],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  async function handleSubmit() {
    if (!file) {
      setError("Please select a file to upload");
      return;
    }
    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title.trim());
    if (description) formData.append("description", description);
    if (categoryId) formData.append("categoryId", categoryId);
    if (ownerEmployeeId) formData.append("ownerEmployeeId", ownerEmployeeId);
    formData.append("status", status);
    if (expiresAt) formData.append("expiresAt", new Date(expiresAt).toISOString());

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    for (const tag of tags) {
      formData.append("tags", tag);
    }

    startTransition(async () => {
      const result = await uploadDocument(formData);
      if (!result.success) {
        setError(result.error ?? "Upload failed");
      } else {
        router.push("/documents");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Upload Document
          </h1>
          <p className="text-muted-foreground">
            Upload a new document to the document library
          </p>
        </div>
      </div>

      {/* File drop zone */}
      <Card>
        <CardContent className="pt-6">
          {file ? (
            <div className="flex items-center gap-3 rounded-md border bg-muted/50 p-4">
              <FileText className="h-8 w-8 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{file.name}</div>
                <div className="text-sm text-muted-foreground">
                  {formatFileSize(file.size)} &middot; {file.type || "unknown type"}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => {
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-12 transition-colors",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/50",
              )}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm font-medium">
                Drop a file here, or click to browse
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                PDF, Word, Excel, images, text &middot; Max{" "}
                {MAX_FILE_SIZE / 1_048_576}MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={ALLOWED_MIME_TYPES.join(",")}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Metadata */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title"
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              rows={3}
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

            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {documentStatusValues.map((s) => (
                    <SelectItem key={s} value={s}>
                      {DOCUMENT_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="expiresAt">Expiration Date</Label>
              <Input
                id="expiresAt"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="tags">Tags</Label>
            <Input
              id="tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Comma-separated tags (e.g. policy, hr, handbook)"
            />
            {tagsInput && (
              <div className="mt-2 flex flex-wrap gap-1">
                {tagsInput
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((tag, i) => (
                    <Badge key={i} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={handleSubmit} disabled={isPending || !file}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Upload Document
        </Button>
        <Button variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
