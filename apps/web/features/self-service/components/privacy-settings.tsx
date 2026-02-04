"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { updatePrivacySettings } from "../actions/privacy-settings";

interface PrivacySettingsProps {
  settings: {
    showPersonalEmail: boolean;
    showPersonalPhone: boolean;
    showMobilePhone: boolean;
    showBirthday: boolean;
    showWorkAnniversary: boolean;
  };
}

const FIELDS = [
  {
    key: "showMobilePhone" as const,
    label: "Mobile Phone",
    description: "Show your mobile phone number in the employee directory",
  },
  {
    key: "showPersonalEmail" as const,
    label: "Personal Email",
    description: "Show your personal email address in the employee directory",
  },
  {
    key: "showPersonalPhone" as const,
    label: "Personal Phone",
    description: "Show your personal phone number in the employee directory",
  },
  {
    key: "showBirthday" as const,
    label: "Birthday",
    description:
      "Show your birthday (month and day only, no year) in the employee directory",
  },
  {
    key: "showWorkAnniversary" as const,
    label: "Work Anniversary",
    description:
      "Show your work anniversary date in the employee directory",
  },
] as const;

export function PrivacySettings({ settings }: PrivacySettingsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [values, setValues] = useState(settings);
  const [saved, setSaved] = useState(false);

  const hasChanges =
    values.showPersonalEmail !== settings.showPersonalEmail ||
    values.showPersonalPhone !== settings.showPersonalPhone ||
    values.showMobilePhone !== settings.showMobilePhone ||
    values.showBirthday !== settings.showBirthday ||
    values.showWorkAnniversary !== settings.showWorkAnniversary;

  async function handleSave() {
    setSaved(false);
    startTransition(async () => {
      const result = await updatePrivacySettings(values);
      if (result.success) {
        setSaved(true);
        router.refresh();
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Directory Privacy</CardTitle>
        <CardDescription>
          Control what personal information is visible to other employees in the
          company directory. Work email, work phone, name, job title, and
          department are always visible.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {FIELDS.map((field) => (
          <div
            key={field.key}
            className="flex items-center justify-between gap-4"
          >
            <div className="space-y-0.5">
              <Label htmlFor={field.key}>{field.label}</Label>
              <p className="text-sm text-muted-foreground">
                {field.description}
              </p>
            </div>
            <Switch
              id={field.key}
              checked={values[field.key]}
              onCheckedChange={(checked) =>
                setValues((prev) => ({ ...prev, [field.key]: checked }))
              }
            />
          </div>
        ))}

        <div className="flex items-center gap-3 pt-4 border-t">
          <Button
            onClick={handleSave}
            disabled={!hasChanges || isPending}
          >
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
          {saved && (
            <p className="text-sm text-green-600">
              Privacy settings updated
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
