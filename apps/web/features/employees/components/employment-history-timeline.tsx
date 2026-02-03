"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  ArrowRight,
  Briefcase,
  Building2,
  DollarSign,
  MapPin,
  UserCheck,
  UserX,
  RefreshCw,
  ArrowUpDown,
  Loader2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { EmploymentHistoryRecord } from "../types";
import { getEmploymentHistory } from "../actions/get-employment-history";

const CHANGE_TYPE_CONFIG: Record<
  string,
  {
    label: string;
    icon: typeof Briefcase;
    variant: "default" | "secondary" | "outline" | "destructive";
  }
> = {
  hire: { label: "Hired", icon: UserCheck, variant: "default" },
  promotion: { label: "Promotion", icon: Briefcase, variant: "default" },
  demotion: { label: "Demotion", icon: Briefcase, variant: "secondary" },
  transfer: { label: "Transfer", icon: MapPin, variant: "secondary" },
  title_change: { label: "Title Change", icon: Briefcase, variant: "outline" },
  department_change: {
    label: "Dept Change",
    icon: Building2,
    variant: "outline",
  },
  salary_change: {
    label: "Salary Change",
    icon: DollarSign,
    variant: "outline",
  },
  status_change: {
    label: "Status Change",
    icon: ArrowUpDown,
    variant: "secondary",
  },
  termination: { label: "Terminated", icon: UserX, variant: "destructive" },
  rehire: { label: "Rehired", icon: RefreshCw, variant: "default" },
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    return format(new Date(value), "MMM d, yyyy");
  } catch {
    return value;
  }
}

function formatCurrency(amount: string | null): string {
  if (!amount) return "—";
  const num = parseFloat(amount);
  if (isNaN(num)) return amount;
  return new Intl.NumberFormat("en-BB", {
    style: "currency",
    currency: "BBD",
  }).format(num);
}

function formatLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function ChangeDetail({
  label,
  from,
  to,
}: {
  label: string;
  from: string | null;
  to: string | null;
}) {
  if (!from && !to) return null;
  // Don't show if both are the same
  if (from === to) return null;

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground min-w-[80px]">{label}:</span>
      {from && (
        <span className="text-muted-foreground line-through">{from}</span>
      )}
      {from && to && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
      {to && <span className="font-medium">{to}</span>}
    </div>
  );
}

function TimelineEntry({ record }: { record: EmploymentHistoryRecord }) {
  const config = CHANGE_TYPE_CONFIG[record.changeType] || {
    label: record.changeType,
    icon: Briefcase,
    variant: "outline" as const,
  };
  const Icon = config.icon;

  return (
    <div className="relative flex gap-4 pb-8 last:pb-0">
      {/* Timeline line */}
      <div className="flex flex-col items-center">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-background">
          <Icon className="h-4 w-4" />
        </div>
        <div className="w-px grow bg-border" />
      </div>

      {/* Content */}
      <div className="flex-1 space-y-1.5 pt-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={config.variant}>{config.label}</Badge>
          <span className="text-sm text-muted-foreground">
            {formatDate(record.effectiveDate)}
          </span>
        </div>

        <div className="rounded-lg border p-3 space-y-1">
          {/* Show relevant changes based on type */}
          <ChangeDetail
            label="Title"
            from={record.previousJobTitleName}
            to={record.newJobTitleName}
          />
          <ChangeDetail
            label="Department"
            from={record.previousDepartmentName}
            to={record.newDepartmentName}
          />
          <ChangeDetail
            label="Location"
            from={record.previousLocationName}
            to={record.newLocationName}
          />
          <ChangeDetail
            label="Salary"
            from={
              record.previousSalary
                ? formatCurrency(record.previousSalary)
                : null
            }
            to={record.newSalary ? formatCurrency(record.newSalary) : null}
          />
          <ChangeDetail
            label="Status"
            from={
              record.previousEmploymentStatus
                ? formatLabel(record.previousEmploymentStatus)
                : null
            }
            to={
              record.newEmploymentStatus
                ? formatLabel(record.newEmploymentStatus)
                : null
            }
          />

          {record.reason && (
            <p className="text-sm text-muted-foreground pt-1">
              <span className="font-medium">Reason:</span> {record.reason}
            </p>
          )}

          {record.changedByName && (
            <p className="text-xs text-muted-foreground">
              Changed by {record.changedByName}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface EmploymentHistoryTimelineProps {
  employeeId: string;
}

export function EmploymentHistoryTimeline({
  employeeId,
}: EmploymentHistoryTimelineProps) {
  const [records, setRecords] = useState<EmploymentHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchHistory() {
      setLoading(true);
      setError(null);

      const result = await getEmploymentHistory({ employeeId });

      if (cancelled) return;

      if (result.success && result.data) {
        setRecords(result.data as EmploymentHistoryRecord[]);
      } else {
        setError(result.error || "Failed to load employment history");
      }
      setLoading(false);
    }

    fetchHistory();

    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border p-6 text-center">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="rounded-lg border p-6 text-center">
        <p className="text-sm text-muted-foreground">
          No employment history records found.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border p-6">
      <h3 className="text-lg font-semibold mb-6">Employment History</h3>
      <div>
        {records.map((record) => (
          <TimelineEntry key={record.id} record={record} />
        ))}
      </div>
    </div>
  );
}
