"use client";

import { useTransition } from "react";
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
import { deleteJobTitle } from "../actions/delete-job-title";

interface JobTitleDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobTitle: {
    id: string;
    title: string;
    employeeCount: number;
  } | null;
}

export function JobTitleDeleteDialog({
  open,
  onOpenChange,
  jobTitle,
}: JobTitleDeleteDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (!jobTitle) return null;

  async function handleDelete() {
    if (!jobTitle) return;
    startTransition(async () => {
      const result = await deleteJobTitle({ id: jobTitle.id });
      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        alert(result.error ?? "Failed to delete job title");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &ldquo;{jobTitle.title}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            {jobTitle.employeeCount > 0 ? (
              <>
                This job title has{" "}
                <strong>{jobTitle.employeeCount} active employee(s)</strong>.
                You must reassign them before deleting this job title.
              </>
            ) : (
              "This action will soft-delete the job title. It can be restored later if needed."
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
