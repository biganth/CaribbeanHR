"use client";

import Link from "next/link";
import { Users, GripVertical } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { OrgChartNode } from "../types";

/** Color classes for each tree depth level */
const LEVEL_COLORS = [
  "border-l-blue-500",
  "border-l-emerald-500",
  "border-l-amber-500",
  "border-l-purple-500",
  "border-l-rose-500",
  "border-l-cyan-500",
  "border-l-orange-500",
  "border-l-indigo-500",
] as const;

const STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  active: "default",
  on_leave: "secondary",
  terminated: "destructive",
  inactive: "outline",
  suspended: "destructive",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  on_leave: "On Leave",
  terminated: "Terminated",
  inactive: "Inactive",
  suspended: "Suspended",
};

interface OrgChartNodeCardProps {
  node: OrgChartNode;
  isHighlighted?: boolean;
  isDraggable?: boolean;
  onDragStart?: (e: React.DragEvent, node: OrgChartNode) => void;
}

export function OrgChartNodeCard({
  node,
  isHighlighted = false,
  isDraggable = false,
  onDragStart,
}: OrgChartNodeCardProps) {
  const displayName = node.preferredName
    ? `${node.preferredName} ${node.lastName}`
    : `${node.firstName} ${node.lastName}`;

  const initials = `${node.firstName[0]}${node.lastName[0]}`.toUpperCase();
  const levelColor = LEVEL_COLORS[node.depth % LEVEL_COLORS.length];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={`
            group relative flex items-center gap-3 rounded-lg border-l-4 border bg-card p-3
            shadow-sm transition-all hover:shadow-md min-w-[220px] max-w-[280px]
            ${levelColor}
            ${isHighlighted ? "ring-2 ring-primary ring-offset-2" : ""}
            ${isDraggable ? "cursor-grab active:cursor-grabbing" : ""}
          `}
          draggable={isDraggable}
          onDragStart={(e) => {
            if (isDraggable && onDragStart) {
              onDragStart(e, node);
            }
          }}
        >
          {isDraggable && (
            <GripVertical className="absolute left-1 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          )}

          <Avatar className="h-10 w-10 shrink-0">
            <AvatarImage src={node.profilePhotoUrl ?? undefined} alt={displayName} />
            <AvatarFallback className="text-xs font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <Link
              href={`/employees/${node.id}`}
              className="font-medium text-sm leading-tight hover:underline truncate block"
            >
              {displayName}
            </Link>
            <p className="text-xs text-muted-foreground truncate">
              {node.jobTitle ?? "No title"}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              {node.employmentStatus !== "active" && (
                <Badge
                  variant={STATUS_VARIANTS[node.employmentStatus] ?? "outline"}
                  className="text-[10px] px-1.5 py-0 h-4"
                >
                  {STATUS_LABELS[node.employmentStatus] ?? node.employmentStatus}
                </Badge>
              )}
              {node.directReportCount > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                  <Users className="h-3 w-3" />
                  {node.directReportCount}
                </span>
              )}
            </div>
          </div>
        </div>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-[250px]">
        <div className="space-y-1 text-xs">
          <p className="font-medium">{displayName}</p>
          <p>{node.employeeNumber}</p>
          {node.jobTitle && <p>{node.jobTitle}</p>}
          {node.departmentName && <p>Dept: {node.departmentName}</p>}
          {node.divisionName && <p>Div: {node.divisionName}</p>}
          {node.locationName && <p>Loc: {node.locationName}</p>}
          {node.directReportCount > 0 && (
            <p>{node.directReportCount} direct report{node.directReportCount !== 1 ? "s" : ""}</p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
