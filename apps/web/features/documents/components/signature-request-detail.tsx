"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Send,
  XCircle,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import {
  sendSignatureRequest,
  cancelSignatureRequest,
} from "../actions/signatures";
import {
  SIGNATURE_REQUEST_STATUS_LABELS,
  SIGNATURE_RECIPIENT_STATUS_LABELS,
} from "../schemas/signature";

interface Recipient {
  id: string;
  employeeId: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  signedAt: Date | null;
  signatureType: string | null;
  declinedAt: Date | null;
  declinedReason: string | null;
  signOrder: number;
  createdAt: Date;
}

interface SignatureRequestDetailProps {
  request: {
    id: string;
    title: string;
    message: string | null;
    status: string;
    documentId: string;
    documentTitle: string | null;
    documentFileName: string | null;
    totalRecipients: number;
    completedRecipients: number;
    sentAt: Date | null;
    completedAt: Date | null;
    expiresAt: Date | null;
    createdAt: Date;
    createdBy: string | null;
    recipients: Recipient[];
  };
}

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  pending:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  completed:
    "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled:
    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  expired:
    "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
};

const recipientStatusIcons: Record<string, typeof CheckCircle2> = {
  pending: Clock,
  signed: CheckCircle2,
  declined: XCircle,
  expired: AlertTriangle,
};

function formatDate(date: Date | null | string) {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function SignatureRequestDetail({
  request,
}: SignatureRequestDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSend = () => {
    startTransition(async () => {
      setError(null);
      const result = await sendSignatureRequest({ requestId: request.id });
      if (!result.success) {
        setError(result.error ?? "Failed to send request");
      } else {
        router.refresh();
      }
    });
  };

  const handleCancel = () => {
    startTransition(async () => {
      setError(null);
      const result = await cancelSignatureRequest({ requestId: request.id });
      if (!result.success) {
        setError(result.error ?? "Failed to cancel request");
      } else {
        router.refresh();
      }
    });
  };

  const progress =
    request.totalRecipients > 0
      ? Math.round(
          (request.completedRecipients / request.totalRecipients) * 100,
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {request.title}
            </h1>
            <Badge
              variant="secondary"
              className={statusColors[request.status] ?? ""}
            >
              {SIGNATURE_REQUEST_STATUS_LABELS[request.status] ??
                request.status}
            </Badge>
          </div>
          {request.message && (
            <p className="text-muted-foreground">{request.message}</p>
          )}
        </div>

        <div className="flex gap-2">
          {request.status === "draft" && (
            <Button onClick={handleSend} disabled={isPending}>
              <Send className="mr-2 h-4 w-4" />
              Send to Recipients
            </Button>
          )}
          {(request.status === "draft" || request.status === "pending") && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={isPending}>
                  <XCircle className="mr-2 h-4 w-4" />
                  Cancel Request
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel Signature Request?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will cancel the request and notify any pending
                    recipients. Signatures already collected will be preserved.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep Request</AlertDialogCancel>
                  <AlertDialogAction onClick={handleCancel}>
                    Cancel Request
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Document</p>
                <Link
                  href={`/documents/${request.documentId}`}
                  className="text-sm font-medium hover:underline"
                >
                  {request.documentTitle ?? "Unknown"}
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Progress</p>
                <p className="text-sm font-medium">
                  {request.completedRecipients} / {request.totalRecipients}{" "}
                  signed ({progress}%)
                </p>
              </div>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-green-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Timeline</p>
                <div className="text-sm">
                  <p>
                    Created: {formatDate(request.createdAt)}
                  </p>
                  {request.sentAt && (
                    <p>Sent: {formatDate(request.sentAt)}</p>
                  )}
                  {request.completedAt && (
                    <p>Completed: {formatDate(request.completedAt)}</p>
                  )}
                  {request.expiresAt && (
                    <p>Expires: {formatDate(request.expiresAt)}</p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recipients table */}
      <Card>
        <CardHeader>
          <CardTitle>Recipients</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px]">Order</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Signature Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {request.recipients.map((recipient) => {
                const StatusIcon =
                  recipientStatusIcons[recipient.status] ?? Clock;
                return (
                  <TableRow key={recipient.id}>
                    <TableCell>
                      <Badge variant="outline" className="tabular-nums">
                        {recipient.signOrder + 1}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {recipient.firstName} {recipient.lastName}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <StatusIcon className="h-4 w-4" />
                        <Badge
                          variant="secondary"
                          className={statusColors[recipient.status] ?? ""}
                        >
                          {SIGNATURE_RECIPIENT_STATUS_LABELS[
                            recipient.status
                          ] ?? recipient.status}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground capitalize">
                      {recipient.signatureType ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {recipient.signedAt
                        ? formatDate(recipient.signedAt)
                        : recipient.declinedAt
                          ? formatDate(recipient.declinedAt)
                          : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[200px] truncate">
                      {recipient.declinedReason ?? "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
