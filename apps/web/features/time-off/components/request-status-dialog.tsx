"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { updateRequestStatus } from "../actions/update-request-status";

interface RequestStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: {
    id: string;
    name: string;
    currentStatus: string;
  } | null;
  action: "approved" | "denied" | "withdrawn" | "cancelled" | null;
}

const ACTION_CONFIG: Record<
  string,
  {
    title: string;
    description: (name: string) => string;
    buttonLabel: string;
    pendingLabel: string;
    buttonClassName: string;
  }
> = {
  approved: {
    title: "Approve Request",
    description: (name) =>
      `Are you sure you want to approve the time-off request for ${name}? This will deduct the days from their balance.`,
    buttonLabel: "Approve",
    pendingLabel: "Approving...",
    buttonClassName: "",
  },
  denied: {
    title: "Deny Request",
    description: (name) =>
      `Are you sure you want to deny the time-off request for ${name}? The pending days will be returned to their balance.`,
    buttonLabel: "Deny",
    pendingLabel: "Denying...",
    buttonClassName:
      "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  },
  withdrawn: {
    title: "Withdraw Request",
    description: (name) =>
      `Are you sure you want to withdraw the time-off request for ${name}? The pending days will be returned to their balance.`,
    buttonLabel: "Withdraw",
    pendingLabel: "Withdrawing...",
    buttonClassName:
      "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  },
  cancelled: {
    title: "Cancel Request",
    description: (name) =>
      `Are you sure you want to cancel the approved time-off request for ${name}? The used days will be refunded to their balance.`,
    buttonLabel: "Cancel Request",
    pendingLabel: "Cancelling...",
    buttonClassName:
      "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  },
};

export function RequestStatusDialog({
  open,
  onOpenChange,
  request,
  action,
}: RequestStatusDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [notes, setNotes] = useState("");

  if (!request || !action) return null;

  const config = ACTION_CONFIG[action];

  async function handleAction() {
    if (!request || !action) return;
    startTransition(async () => {
      const result = await updateRequestStatus({
        id: request.id,
        status: action,
        notes: notes || undefined,
      });
      if (result.success) {
        setNotes("");
        onOpenChange(false);
        router.refresh();
      } else {
        alert(result.error ?? "Failed to update request status");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {config.title} for &ldquo;{request.name}&rdquo;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {config.description(request.name)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="py-2">
          <Textarea
            placeholder="Optional notes..."
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setNotes("")}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleAction}
            disabled={isPending}
            className={config.buttonClassName}
          >
            {isPending ? config.pendingLabel : config.buttonLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
