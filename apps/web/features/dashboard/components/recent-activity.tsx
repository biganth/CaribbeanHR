"use client";

import { Badge } from "@/components/ui/badge";
import {
  UserPlus,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Briefcase,
  Building2,
  MapPin,
  DollarSign,
  UserX,
  RefreshCw,
} from "lucide-react";

const CHANGE_TYPE_CONFIG: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }>; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  hire: { label: "Hired", icon: UserPlus, variant: "default" },
  promotion: { label: "Promoted", icon: ArrowUpRight, variant: "default" },
  demotion: { label: "Demoted", icon: ArrowDownRight, variant: "secondary" },
  transfer: { label: "Transferred", icon: ArrowRight, variant: "secondary" },
  title_change: { label: "Title Change", icon: Briefcase, variant: "outline" },
  department_change: { label: "Dept Change", icon: Building2, variant: "outline" },
  salary_change: { label: "Salary Change", icon: DollarSign, variant: "outline" },
  status_change: { label: "Status Change", icon: RefreshCw, variant: "secondary" },
  termination: { label: "Terminated", icon: UserX, variant: "destructive" },
  rehire: { label: "Rehired", icon: UserPlus, variant: "default" },
};

interface RecentActivityProps {
  data: {
    id: string;
    changeType: string;
    effectiveDate: string;
    reason: string | null;
    firstName: string;
    lastName: string;
    employeeNumber: string | null;
  }[];
}

export function RecentActivity({ data }: RecentActivityProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-muted-foreground text-sm">
        No recent activity
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((event) => {
        const config = CHANGE_TYPE_CONFIG[event.changeType] ?? {
          label: event.changeType,
          icon: RefreshCw,
          variant: "outline" as const,
        };
        const Icon = config.icon;
        return (
          <div key={event.id} className="flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium truncate">
                  {event.firstName} {event.lastName}
                </span>
                <Badge variant={config.variant} className="text-xs shrink-0">
                  {config.label}
                </Badge>
              </div>
              {event.reason && (
                <p className="text-xs text-muted-foreground truncate">
                  {event.reason}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {new Date(event.effectiveDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
