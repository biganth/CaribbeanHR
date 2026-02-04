"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import {
  FileText,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Download,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

import {
  listMyPendingAcknowledgments,
  acknowledgeDocument,
} from "../actions/acknowledgments";
import { getDocumentDownloadUrl } from "../actions/documents";

interface DocumentAckRow {
  documentId: string;
  title: string;
  description: string | null;
  fileName: string;
  fileType: string;
  fileSize: number;
  status: string;
  createdAt: string | Date;
  expiresAt: string | Date | null;
  acknowledgedAt: string | Date | null;
  acknowledgmentId: string | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

function formatDate(value: string | Date | null): string {
  if (!value) return "—";
  try {
    return format(new Date(value), "MMM d, yyyy");
  } catch {
    return "—";
  }
}

export function PortalDocumentsPage() {
  const [pendingDocs, setPendingDocs] = useState<DocumentAckRow[]>([]);
  const [acknowledgedDocs, setAcknowledgedDocs] = useState<DocumentAckRow[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [ackDialogDoc, setAckDialogDoc] = useState<DocumentAckRow | null>(
    null,
  );
  const [ackNotes, setAckNotes] = useState("");
  const [acknowledging, startAck] = useTransition();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingResult, allResult] = await Promise.all([
        listMyPendingAcknowledgments({
          includeAcknowledged: false,
          limit: 100,
        }),
        listMyPendingAcknowledgments({
          includeAcknowledged: true,
          limit: 100,
        }),
      ]);

      if (pendingResult.success && pendingResult.data) {
        setPendingDocs(pendingResult.data.rows as DocumentAckRow[]);
      }
      if (allResult.success && allResult.data) {
        setAcknowledgedDocs(
          (allResult.data.rows as DocumentAckRow[]).filter(
            (d) => d.acknowledgedAt !== null,
          ),
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleAcknowledge = (doc: DocumentAckRow) => {
    setAckDialogDoc(doc);
    setAckNotes("");
  };

  const confirmAcknowledge = () => {
    if (!ackDialogDoc) return;

    startAck(async () => {
      const result = await acknowledgeDocument({
        documentId: ackDialogDoc.documentId,
        notes: ackNotes || null,
      });

      if (result.success) {
        setAckDialogDoc(null);
        fetchDocuments();
      }
    });
  };

  const handleDownload = async (docId: string) => {
    setDownloadingId(docId);
    try {
      const result = await getDocumentDownloadUrl({ id: docId });
      if (result.success && result.data?.url) {
        window.open(result.data.url, "_blank");
      }
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Documents</h1>
        <p className="text-muted-foreground">
          Review and acknowledge documents assigned to you.
        </p>
      </div>

      {pendingDocs.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20">
          <CardContent className="flex items-center gap-3 py-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
              You have {pendingDocs.length} document
              {pendingDocs.length !== 1 ? "s" : ""} pending acknowledgment.
            </p>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending
            {pendingDocs.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {pendingDocs.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="acknowledged">Acknowledged</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4 space-y-4">
          {pendingDocs.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle2 className="mb-4 h-12 w-12 text-green-500" />
                <h4 className="text-sm font-medium">All caught up!</h4>
                <p className="mt-1 text-sm text-muted-foreground">
                  No documents are waiting for your acknowledgment.
                </p>
              </CardContent>
            </Card>
          ) : (
            pendingDocs.map((doc) => (
              <DocumentCard
                key={doc.documentId}
                doc={doc}
                onAcknowledge={() => handleAcknowledge(doc)}
                onDownload={() => handleDownload(doc.documentId)}
                downloading={downloadingId === doc.documentId}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="acknowledged" className="mt-4 space-y-4">
          {acknowledgedDocs.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
                <h4 className="text-sm font-medium">No acknowledged documents</h4>
                <p className="mt-1 text-sm text-muted-foreground">
                  Documents you acknowledge will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            acknowledgedDocs.map((doc) => (
              <DocumentCard
                key={doc.documentId}
                doc={doc}
                acknowledged
                onDownload={() => handleDownload(doc.documentId)}
                downloading={downloadingId === doc.documentId}
              />
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Acknowledgment Dialog */}
      <Dialog
        open={!!ackDialogDoc}
        onOpenChange={(open) => {
          if (!open) setAckDialogDoc(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Acknowledge Document</DialogTitle>
            <DialogDescription>
              Confirm that you have read and understood &ldquo;
              {ackDialogDoc?.title}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-md border p-3">
              <div className="flex items-center gap-3">
                <FileText className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-medium">{ackDialogDoc?.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {ackDialogDoc?.fileName} &middot;{" "}
                    {ackDialogDoc ? formatFileSize(ackDialogDoc.fileSize) : ""}
                  </p>
                </div>
              </div>
              {ackDialogDoc?.description && (
                <>
                  <Separator className="my-2" />
                  <p className="text-sm text-muted-foreground">
                    {ackDialogDoc.description}
                  </p>
                </>
              )}
            </div>

            <div>
              <Label htmlFor="ack-notes">Notes (optional)</Label>
              <Textarea
                id="ack-notes"
                value={ackNotes}
                onChange={(e) => setAckNotes(e.target.value)}
                placeholder="Any comments or notes..."
                rows={2}
                className="mt-1"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setAckDialogDoc(null)}
                disabled={acknowledging}
              >
                Cancel
              </Button>
              <Button onClick={confirmAcknowledge} disabled={acknowledging}>
                {acknowledging ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Check className="mr-2 h-4 w-4" />
                )}
                I Acknowledge
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-component: Document Card
// ---------------------------------------------------------------------------

function DocumentCard({
  doc,
  acknowledged,
  onAcknowledge,
  onDownload,
  downloading,
}: {
  doc: DocumentAckRow;
  acknowledged?: boolean;
  onAcknowledge?: () => void;
  onDownload: () => void;
  downloading: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-start gap-4 py-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
          <FileText className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium truncate">{doc.title}</h4>
            <Badge variant="outline" className="text-xs uppercase shrink-0">
              {doc.fileType}
            </Badge>
          </div>
          {doc.description && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
              {doc.description}
            </p>
          )}
          <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
            <span>{formatFileSize(doc.fileSize)}</span>
            <span>Added {formatDate(doc.createdAt)}</span>
            {doc.expiresAt && (
              <span className={new Date(doc.expiresAt) < new Date() ? "text-destructive" : ""}>
                Expires {formatDate(doc.expiresAt)}
              </span>
            )}
            {acknowledged && doc.acknowledgedAt && (
              <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-3 w-3" />
                Acknowledged {formatDate(doc.acknowledgedAt)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={onDownload}
            disabled={downloading}
          >
            {downloading ? (
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            ) : (
              <Download className="mr-1 h-3 w-3" />
            )}
            Download
          </Button>
          {!acknowledged && onAcknowledge && (
            <Button size="sm" onClick={onAcknowledge}>
              <Check className="mr-1 h-3 w-3" />
              Acknowledge
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
