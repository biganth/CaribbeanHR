"use client";

import { useState, useTransition } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OrgChartNode } from "../types";

interface ReassignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: OrgChartNode | null;
  newManager: OrgChartNode | null;
  onConfirm: (reason: string | null) => void;
  isPending: boolean;
}

export function ReassignDialog({
  open,
  onOpenChange,
  employee,
  newManager,
  onConfirm,
  isPending,
}: ReassignDialogProps) {
  const [reason, setReason] = useState("");

  if (!employee || !newManager) return null;

  const employeeName = employee.preferredName
    ? `${employee.preferredName} ${employee.lastName}`
    : `${employee.firstName} ${employee.lastName}`;

  const managerName = newManager.preferredName
    ? `${newManager.preferredName} ${newManager.lastName}`
    : `${newManager.firstName} ${newManager.lastName}`;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reassign Reporting Structure</AlertDialogTitle>
          <AlertDialogDescription>
            Move <strong>{employeeName}</strong> to report to{" "}
            <strong>{managerName}</strong>?
            {employee.directReportCount > 0 && (
              <>
                {" "}
                Note: {employeeName} has {employee.directReportCount} direct
                report{employee.directReportCount !== 1 ? "s" : ""} who will
                remain under them.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2 py-2">
          <Label htmlFor="reason">Reason (optional)</Label>
          <Input
            id="reason"
            placeholder="e.g., Department restructuring"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground">
            This will be recorded in the employment history.
          </p>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => onConfirm(reason || null)}
            disabled={isPending}
          >
            {isPending ? "Updating..." : "Confirm Reassignment"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
