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
import { deleteLocation } from "../actions/delete-location";

interface LocationDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: {
    id: string;
    name: string;
    employeeCount: number;
  } | null;
}

export function LocationDeleteDialog({
  open,
  onOpenChange,
  location,
}: LocationDeleteDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (!location) return null;

  async function handleDelete() {
    if (!location) return;
    startTransition(async () => {
      const result = await deleteLocation({ id: location.id });
      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        alert(result.error ?? "Failed to delete location");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete &ldquo;{location.name}&rdquo;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {location.employeeCount > 0 ? (
              <>
                This location has{" "}
                <strong>{location.employeeCount} active employee(s)</strong>.
                You must reassign them before deleting this location.
              </>
            ) : (
              "This action will soft-delete the location. It can be restored later if needed."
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
