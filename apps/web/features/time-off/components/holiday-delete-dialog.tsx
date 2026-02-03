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
import { deleteHoliday } from "../actions/delete-holiday";

interface HolidayDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  holiday: {
    id: string;
    name: string;
  } | null;
}

export function HolidayDeleteDialog({
  open,
  onOpenChange,
  holiday,
}: HolidayDeleteDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (!holiday) return null;

  async function handleDelete() {
    if (!holiday) return;
    startTransition(async () => {
      const result = await deleteHoliday({ id: holiday.id });
      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        alert(result.error ?? "Failed to delete holiday");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete &ldquo;{holiday.name}&rdquo;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete this public holiday. This action cannot
            be undone.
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
