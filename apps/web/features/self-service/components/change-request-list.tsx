"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Loader2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { cancelChangeRequest } from "../actions/change-requests";
import type { ChangeRequestItem } from "./my-profile";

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

interface ChangeRequestListProps {
  requests: ChangeRequestItem[];
  showCancel?: boolean;
}

export function ChangeRequestList({
  requests,
  showCancel = false,
}: ChangeRequestListProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  function handleCancel(id: string) {
    startTransition(async () => {
      const result = await cancelChangeRequest({ id });
      if (result.success) {
        toast({ title: "Request cancelled" });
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

  if (requests.length === 0) {
    return (
      <div className="rounded-lg border p-6 text-center text-muted-foreground">
        No change requests found.
      </div>
    );
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Field</TableHead>
            <TableHead>Current</TableHead>
            <TableHead>Requested</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Notes</TableHead>
            {showCancel && <TableHead className="w-[100px]" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => {
            const config = STATUS_CONFIG[request.status];
            const Icon = config?.icon ?? Clock;

            return (
              <TableRow key={request.id}>
                <TableCell className="font-medium">
                  {FIELD_LABELS[request.fieldName] ?? request.fieldName}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {request.currentValue || "—"}
                </TableCell>
                <TableCell>{request.requestedValue || "—"}</TableCell>
                <TableCell>
                  <Badge variant={config?.variant ?? "secondary"}>
                    <Icon className="mr-1 h-3 w-3" />
                    {config?.label ?? request.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {format(new Date(request.createdAt), "MMM d, yyyy")}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                  {request.status === "denied"
                    ? request.reviewerNotes
                    : request.reason || "—"}
                </TableCell>
                {showCancel && (
                  <TableCell>
                    {request.status === "pending" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCancel(request.id)}
                        disabled={isPending}
                      >
                        {isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Cancel"
                        )}
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
