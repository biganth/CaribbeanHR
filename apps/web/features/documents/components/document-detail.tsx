"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Download,
  Archive,
  RotateCcw,
  Trash2,
  FileText,
  Clock,
  User,
  Folder,
  Tag,
  Loader2,
  Calendar,
  CheckCircle2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type {
  DocumentDetailData,
  DocumentVersionRow,
  DocumentAccessLogRow,
} from "../types";
import {
  getDocumentDownloadUrl,
  archiveDocument,
  restoreDocument,
  deleteDocument,
} from "../actions/documents";
import { getAcknowledgmentStats, listDocumentAcknowledgments } from "../actions/acknowledgments";
import { DOCUMENT_STATUS_LABELS } from "../schemas/document";

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  draft: "secondary",
  archived: "outline",
  expired: "destructive",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

interface DocumentDetailProps {
  document: DocumentDetailData;
  versions: DocumentVersionRow[];
  accessLog: DocumentAccessLogRow[];
  accessLogTotal: number;
  downloadUrl: string | null;
}

export function DocumentDetail({
  document: doc,
  versions,
  accessLog,
  accessLogTotal,
  downloadUrl,
}: DocumentDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Acknowledgment stats
  const [ackStats, setAckStats] = useState<{
    totalGranted: number;
    totalAcknowledged: number;
    pending: number;
    percentage: number;
  } | null>(null);
  const [ackRows, setAckRows] = useState<
    { id: string; firstName: string; lastName: string; employeeNumber: string | null; acknowledgedAt: string | Date; notes: string | null }[]
  >([]);

  const fetchAckData = useCallback(async () => {
    const [statsResult, rowsResult] = await Promise.all([
      getAcknowledgmentStats({ documentId: doc.id }),
      listDocumentAcknowledgments({ documentId: doc.id, limit: 50, offset: 0 }),
    ]);
    if (statsResult.success && statsResult.data) {
      setAckStats(statsResult.data);
    }
    if (rowsResult.success && rowsResult.data) {
      setAckRows(rowsResult.data.rows);
    }
  }, [doc.id]);

  useEffect(() => {
    fetchAckData();
  }, [fetchAckData]);

  const isPdf = doc.mimeType === "application/pdf";
  const isImage = doc.mimeType?.startsWith("image/");

  async function handleDownload() {
    startTransition(async () => {
      const result = await getDocumentDownloadUrl({ id: doc.id });
      if (result.success && result.data?.url) {
        window.open(result.data.url, "_blank");
      } else {
        setError(result.error ?? "Failed to generate download URL");
      }
    });
  }

  async function handleArchive() {
    startTransition(async () => {
      const result = await archiveDocument({ id: doc.id });
      if (result.success) {
        router.refresh();
      } else {
        setError(result.error ?? "Failed to archive document");
      }
    });
  }

  async function handleRestore() {
    startTransition(async () => {
      const result = await restoreDocument({ id: doc.id });
      if (result.success) {
        router.refresh();
      } else {
        setError(result.error ?? "Failed to restore document");
      }
    });
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this draft document? This cannot be undone.")) {
      return;
    }
    startTransition(async () => {
      const result = await deleteDocument({ id: doc.id });
      if (result.success) {
        router.push("/documents");
      } else {
        setError(result.error ?? "Failed to delete document");
      }
    });
  }

  const ownerName =
    doc.ownerFirstName && doc.ownerLastName
      ? `${doc.ownerFirstName} ${doc.ownerLastName}`
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{doc.title}</h1>
            <Badge variant={statusVariants[doc.status]}>
              {DOCUMENT_STATUS_LABELS[doc.status]}
            </Badge>
          </div>
          <p className="mt-1 text-muted-foreground">
            {doc.fileName} &middot; {formatFileSize(doc.fileSize)} &middot;
            Version {doc.versionNumber}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleDownload} disabled={isPending}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download
          </Button>
          {doc.status === "active" && (
            <Button
              variant="outline"
              onClick={handleArchive}
              disabled={isPending}
            >
              <Archive className="mr-2 h-4 w-4" />
              Archive
            </Button>
          )}
          {doc.status === "archived" && (
            <Button
              variant="outline"
              onClick={handleRestore}
              disabled={isPending}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Restore
            </Button>
          )}
          {doc.status === "draft" && (
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Preview + Description */}
        <div className="space-y-6 lg:col-span-2">
          {/* PDF / Image preview */}
          {downloadUrl && (isPdf || isImage) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Preview</CardTitle>
              </CardHeader>
              <CardContent>
                {isPdf ? (
                  <iframe
                    src={downloadUrl}
                    className="h-[600px] w-full rounded-md border"
                    title={`Preview of ${doc.title}`}
                  />
                ) : (
                  <img
                    src={downloadUrl}
                    alt={doc.title}
                    className="max-h-[600px] rounded-md border object-contain"
                  />
                )}
              </CardContent>
            </Card>
          )}

          {doc.description && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm">{doc.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Version History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Version History</CardTitle>
            </CardHeader>
            <CardContent>
              {versions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No version history available.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>File</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {versions.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm">
                              v{v.version_number}
                            </span>
                            {v.is_latest_version && (
                              <Badge variant="default" className="text-xs">
                                Latest
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {v.file_name}
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatFileSize(v.file_size)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(v.created_at), "MMM d, yyyy h:mm a")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Access Log */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Access Log{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  ({accessLogTotal} entries)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {accessLog.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No access log entries yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accessLog.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="text-sm">
                          {entry.employeeFirstName && entry.employeeLastName
                            ? `${entry.employeeFirstName} ${entry.employeeLastName}`
                            : "Unknown"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {entry.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {format(
                            new Date(entry.accessedAt),
                            "MMM d, yyyy h:mm a",
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Metadata Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground">File</div>
                  <div className="text-sm">{doc.fileName}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatFileSize(doc.fileSize)} &middot;{" "}
                    {doc.mimeType ?? doc.fileType}
                  </div>
                </div>
              </div>

              {doc.categoryName && (
                <div className="flex items-start gap-2">
                  <Folder className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Category
                    </div>
                    <div className="text-sm">{doc.categoryName}</div>
                  </div>
                </div>
              )}

              {ownerName && (
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="text-xs text-muted-foreground">Owner</div>
                    <div className="text-sm">{ownerName}</div>
                  </div>
                </div>
              )}

              {doc.tags && doc.tags.length > 0 && (
                <div className="flex items-start gap-2">
                  <Tag className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="text-xs text-muted-foreground">Tags</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {doc.tags.map((tag, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {doc.expiresAt && (
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Expires
                    </div>
                    <div className="text-sm">
                      {format(new Date(doc.expiresAt), "MMM d, yyyy")}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground">Created</div>
                  <div className="text-sm">
                    {format(new Date(doc.createdAt), "MMM d, yyyy h:mm a")}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Updated
                  </div>
                  <div className="text-sm">
                    {format(new Date(doc.updatedAt), "MMM d, yyyy h:mm a")}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Acknowledgment Stats */}
          {ackStats && ackStats.totalGranted > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CheckCircle2 className="h-4 w-4" />
                  Acknowledgments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {ackStats.totalAcknowledged} of {ackStats.totalGranted}{" "}
                    acknowledged
                  </span>
                  <span className="font-medium">{ackStats.percentage}%</span>
                </div>
                <Progress value={ackStats.percentage} className="h-2" />
                {ackRows.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {ackRows.slice(0, 5).map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between text-xs"
                      >
                        <span>
                          {row.firstName} {row.lastName}
                        </span>
                        <span className="text-muted-foreground">
                          {format(
                            new Date(row.acknowledgedAt),
                            "MMM d, yyyy",
                          )}
                        </span>
                      </div>
                    ))}
                    {ackRows.length > 5 && (
                      <p className="text-xs text-muted-foreground">
                        +{ackRows.length - 5} more
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
