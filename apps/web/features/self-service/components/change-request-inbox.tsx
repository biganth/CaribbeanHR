"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Ban,
  Loader2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  approveChangeRequest,
  denyChangeRequest,
} from "../actions/change-requests";

const FIELD_LABELS: Record<string, string> = {
  firstName: "First Name",
  middleName: "Middle Name",
  lastName: "Last Name",
  preferredName: "Preferred Name",
  maritalStatus: "Marital Status",
};

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "outline" | "destructive";
    icon: typeof Clock;
  }
> = {
  pending: { label: "Pending", variant: "secondary", icon: Clock },
  approved: { label: "Approved", variant: "default", icon: CheckCircle2 },
  denied: { label: "Denied", variant: "destructive", icon: XCircle },
  cancelled: { label: "Cancelled", variant: "outline", icon: Ban },
};

export interface ChangeRequestWithEmployee {
  id: string;
  employeeId: string;
  fieldName: string;
  currentValue: string | null;
  requestedValue: string | null;
  status: "pending" | "approved" | "denied" | "cancelled";
  reason: string | null;
  reviewerNotes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | Date | null;
  createdAt: string | Date;
  employeeName: string;
  employeeNumber: string;
}

interface ChangeRequestInboxProps {
  requests: ChangeRequestWithEmployee[];
  total: number;
  statusFilter: string;
}

export function ChangeRequestInbox({
  requests,
  total,
  statusFilter,
}: ChangeRequestInboxProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [reviewDialog, setReviewDialog] = useState<{
    request: ChangeRequestWithEmployee;
    action: "approve" | "deny";
  } | null>(null);
  const [reviewerNotes, setReviewerNotes] = useState("");
  const [filter, setFilter] = useState(statusFilter);

  function handleFilterChange(value: string) {
    setFilter(value);
    const params = new URLSearchParams(window.location.search);
    params.set("status", value);
    router.push(`/change-requests?${params.toString()}`);
  }

  function openReviewDialog(
    request: ChangeRequestWithEmployee,
    action: "approve" | "deny",
  ) {
    setReviewDialog({ request, action });
    setReviewerNotes("");
  }

  function handleReview() {
    if (!reviewDialog) return;

    startTransition(async () => {
      const { request, action } = reviewDialog;

      const result =
        action === "approve"
          ? await approveChangeRequest({
              id: request.id,
              reviewerNotes: reviewerNotes || undefined,
            })
          : await denyChangeRequest({
              id: request.id,
              reviewerNotes: reviewerNotes,
            });

      if (result.success) {
        toast({
          title: action === "approve" ? "Request approved" : "Request denied",
          description:
            action === "approve"
              ? `${request.employeeName}'s ${FIELD_LABELS[request.fieldName] ?? request.fieldName} has been updated.`
              : `The change request has been denied.`,
        });
        setReviewDialog(null);
        router.refresh();
      } else {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Change Requests</h1>
          <p className="text-muted-foreground">
            Review and approve employee profile change requests
          </p>
        </div>
        <Select value={filter} onValueChange={handleFilterChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="denied">Denied</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-lg border p-12 text-center text-muted-foreground">
          No {filter} change requests found.
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Field</TableHead>
                <TableHead>Current Value</TableHead>
                <TableHead>Requested Value</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                {filter === "pending" && (
                  <TableHead className="w-[180px]">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => {
                const config = STATUS_CONFIG[request.status];
                const Icon = config?.icon ?? Clock;

                return (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{request.employeeName}</p>
                        <p className="text-xs text-muted-foreground">
                          {request.employeeNumber}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {FIELD_LABELS[request.fieldName] ?? request.fieldName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {request.currentValue || "—"}
                    </TableCell>
                    <TableCell className="font-medium">
                      {request.requestedValue || "—"}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                      {request.reason || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(request.createdAt), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={config?.variant ?? "secondary"}>
                        <Icon className="mr-1 h-3 w-3" />
                        {config?.label ?? request.status}
                      </Badge>
                    </TableCell>
                    {filter === "pending" && (
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() =>
                              openReviewDialog(request, "approve")
                            }
                          >
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                            Approve
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openReviewDialog(request, "deny")}
                          >
                            <XCircle className="mr-1 h-3 w-3" />
                            Deny
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        {total} {filter} request{total !== 1 ? "s" : ""} total
      </p>

      {/* Review dialog */}
      <Dialog
        open={!!reviewDialog}
        onOpenChange={(open) => !open && setReviewDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewDialog?.action === "approve"
                ? "Approve Change Request"
                : "Deny Change Request"}
            </DialogTitle>
            <DialogDescription>
              {reviewDialog && (
                <>
                  <strong>{reviewDialog.request.employeeName}</strong> requested
                  to change{" "}
                  <strong>
                    {FIELD_LABELS[reviewDialog.request.fieldName] ??
                      reviewDialog.request.fieldName}
                  </strong>{" "}
                  from &quot;{reviewDialog.request.currentValue || "—"}&quot; to
                  &quot;{reviewDialog.request.requestedValue || "—"}&quot;
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {reviewDialog?.request.reason && (
              <div className="space-y-2">
                <Label>Employee&apos;s Reason</Label>
                <p className="text-sm text-muted-foreground rounded-md bg-muted p-3">
                  {reviewDialog.request.reason}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="reviewerNotes">
                Notes{" "}
                {reviewDialog?.action === "deny" ? "(required)" : "(optional)"}
              </Label>
              <Textarea
                id="reviewerNotes"
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                placeholder={
                  reviewDialog?.action === "deny"
                    ? "Please provide a reason for denial"
                    : "Optional notes for the employee"
                }
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReviewDialog(null)}
            >
              Cancel
            </Button>
            <Button
              variant={
                reviewDialog?.action === "approve" ? "default" : "destructive"
              }
              onClick={handleReview}
              disabled={
                isPending ||
                (reviewDialog?.action === "deny" && !reviewerNotes.trim())
              }
            >
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : reviewDialog?.action === "approve" ? (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              ) : (
                <XCircle className="mr-2 h-4 w-4" />
              )}
              {reviewDialog?.action === "approve" ? "Approve" : "Deny"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
