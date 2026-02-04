"use client";

import { useState, useTransition, useEffect } from "react";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { getPreferences } from "../actions/preferences";
import { updatePreferencesBatch } from "../actions/preferences";
import {
  NOTIFICATION_TYPE_CATEGORIES,
  NOTIFICATION_TYPE_LABELS,
  notificationFrequencyValues,
} from "../schemas/notifications";

type PreferenceRow = {
  notificationType: string;
  inApp: boolean;
  email: boolean;
  push: boolean;
  frequency: (typeof notificationFrequencyValues)[number];
};

const FREQUENCY_LABELS: Record<string, string> = {
  immediate: "Immediate",
  daily_digest: "Daily Digest",
  weekly_digest: "Weekly Digest",
  never: "Never",
};

const DEFAULT_PREFERENCE: Omit<PreferenceRow, "notificationType"> = {
  inApp: true,
  email: true,
  push: false,
  frequency: "immediate",
};

export function NotificationPreferences() {
  const [isPending, startTransition] = useTransition();
  const [preferences, setPreferences] = useState<Map<string, PreferenceRow>>(
    new Map(),
  );
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    startTransition(async () => {
      const result = await getPreferences({});
      if (result.success && result.data) {
        const prefMap = new Map<string, PreferenceRow>();
        for (const pref of result.data) {
          prefMap.set(pref.notificationType, {
            notificationType: pref.notificationType,
            inApp: pref.inApp,
            email: pref.email,
            push: pref.push,
            frequency:
              pref.frequency as (typeof notificationFrequencyValues)[number],
          });
        }
        setPreferences(prefMap);
        setLoaded(true);
      }
    });
  }, []);

  const getPref = (type: string): PreferenceRow => {
    return (
      preferences.get(type) ?? { notificationType: type, ...DEFAULT_PREFERENCE }
    );
  };

  const updatePref = (type: string, field: string, value: unknown) => {
    setPreferences((prev) => {
      const next = new Map(prev);
      const current = getPref(type);
      next.set(type, { ...current, [field]: value });
      return next;
    });
    setDirty(true);
    setSaveMessage("");
  };

  const handleSave = () => {
    startTransition(async () => {
      // Collect all preferences that differ from defaults or are already saved
      const allTypes: string[] = [];
      for (const category of Object.values(NOTIFICATION_TYPE_CATEGORIES)) {
        allTypes.push(...category.types);
      }

      const prefsToSave = allTypes.map((type) => {
        const pref = getPref(type);
        return {
          notificationType: type,
          inApp: pref.inApp,
          email: pref.email,
          push: pref.push,
          frequency: pref.frequency,
        };
      });

      const result = await updatePreferencesBatch({
        preferences: prefsToSave,
      });
      if (result.success) {
        setDirty(false);
        setSaveMessage("Preferences saved");
        setTimeout(() => setSaveMessage(""), 3000);
      }
    });
  };

  if (!loaded) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Notification Preferences
          </h1>
          <p className="text-muted-foreground">
            Choose how you want to be notified for each type of event.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saveMessage && (
            <span className="text-sm text-green-600">{saveMessage}</span>
          )}
          <Button onClick={handleSave} disabled={!dirty || isPending}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Preferences
          </Button>
        </div>
      </div>

      {Object.entries(NOTIFICATION_TYPE_CATEGORIES).map(
        ([categoryKey, category]) => (
          <Card key={categoryKey}>
            <CardHeader>
              <CardTitle className="text-lg">{category.label}</CardTitle>
              <CardDescription>
                Configure notification delivery for {category.label.toLowerCase()}{" "}
                events.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[250px]">Type</TableHead>
                    <TableHead className="text-center">In-App</TableHead>
                    <TableHead className="text-center">Email</TableHead>
                    <TableHead className="text-center">Push</TableHead>
                    <TableHead className="w-[180px]">Frequency</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {category.types.map((type) => {
                    const pref = getPref(type);
                    return (
                      <TableRow key={type}>
                        <TableCell className="font-medium">
                          {NOTIFICATION_TYPE_LABELS[type] ?? type}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <Switch
                              checked={pref.inApp}
                              onCheckedChange={(v) =>
                                updatePref(type, "inApp", v)
                              }
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <Switch
                              checked={pref.email}
                              onCheckedChange={(v) =>
                                updatePref(type, "email", v)
                              }
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <Switch
                              checked={pref.push}
                              onCheckedChange={(v) =>
                                updatePref(type, "push", v)
                              }
                              disabled
                            />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={pref.frequency}
                            onValueChange={(v) =>
                              updatePref(type, "frequency", v)
                            }
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {notificationFrequencyValues.map((freq) => (
                                <SelectItem key={freq} value={freq}>
                                  {FREQUENCY_LABELS[freq]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ),
      )}

      <p className="text-xs text-muted-foreground">
        Push notifications are not yet available and will be enabled in a future
        update.
      </p>
    </div>
  );
}
