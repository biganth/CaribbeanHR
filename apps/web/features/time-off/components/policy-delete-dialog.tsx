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
import { deletePolicy } from "../actions/delete-policy";

interface PolicyDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policy: {
    id: string;
    name: string;
  } | null;
}

export function PolicyDeleteDialog({
  open,
  onOpenChange,
  policy,
}: PolicyDeleteDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (!policy) return null;

  async function handleDelete() {
    if (!policy) return;
    startTransition(async () => {
      const result = await deletePolicy({ id: policy.id });
      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        alert(result.error ?? "Failed to delete policy");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete &ldquo;{policy.name}&rdquo;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This will soft-delete the time-off policy. Existing requests and
            balances associated with this policy will be preserved. The policy
            can be restored later if needed.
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
