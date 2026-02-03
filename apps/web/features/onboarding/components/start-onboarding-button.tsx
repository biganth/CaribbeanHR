"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StartOnboardingDialog } from "./start-onboarding-dialog";

interface StartOnboardingButtonProps {
  employeeId: string;
  employeeName: string;
  templates: Array<{ id: string; name: string }>;
  employees: Array<{ id: string; name: string }>;
}

export function StartOnboardingButton({
  employeeId,
  employeeName,
  templates,
  employees,
}: StartOnboardingButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <UserPlus className="mr-2 h-4 w-4" />
        Start Onboarding
      </Button>
      <StartOnboardingDialog
        open={open}
        onOpenChange={setOpen}
        employeeId={employeeId}
        employeeName={employeeName}
        templates={templates}
        employees={employees}
      />
    </>
  );
}
