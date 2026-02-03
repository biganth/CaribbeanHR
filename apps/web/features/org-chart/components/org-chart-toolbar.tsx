"use client";

import { useState, useEffect } from "react";
import {
  Search,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Printer,
  GripVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Toggle } from "@/components/ui/toggle";
import { Separator } from "@/components/ui/separator";

interface FilterOption {
  id: string;
  name: string;
}

interface OrgChartToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  departmentId: string | null;
  onDepartmentChange: (id: string | null) => void;
  departments: FilterOption[];
  divisionId: string | null;
  onDivisionChange: (id: string | null) => void;
  divisions: FilterOption[];
  zoom: number;
  onZoomChange: (zoom: number) => void;
  isDragEnabled: boolean;
  onDragEnabledChange: (enabled: boolean) => void;
  onPrint: () => void;
  onFitToScreen: () => void;
}

export function OrgChartToolbar({
  searchQuery,
  onSearchChange,
  departmentId,
  onDepartmentChange,
  departments,
  divisionId,
  onDivisionChange,
  divisions,
  zoom,
  onZoomChange,
  isDragEnabled,
  onDragEnabledChange,
  onPrint,
  onFitToScreen,
}: OrgChartToolbarProps) {
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange]);

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px] max-w-[300px]">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search employees..."
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          className="pl-8 h-8"
        />
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Department filter */}
      <Select
        value={departmentId ?? "all"}
        onValueChange={(v) => onDepartmentChange(v === "all" ? null : v)}
      >
        <SelectTrigger className="w-[160px] h-8">
          <SelectValue placeholder="Department" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Departments</SelectItem>
          {departments.map((d) => (
            <SelectItem key={d.id} value={d.id}>
              {d.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Division filter */}
      <Select
        value={divisionId ?? "all"}
        onValueChange={(v) => onDivisionChange(v === "all" ? null : v)}
      >
        <SelectTrigger className="w-[160px] h-8">
          <SelectValue placeholder="Division" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Divisions</SelectItem>
          {divisions.map((d) => (
            <SelectItem key={d.id} value={d.id}>
              {d.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Separator orientation="vertical" className="h-6" />

      {/* Zoom controls */}
      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onZoomChange(Math.max(0.25, zoom - 0.1))}
              disabled={zoom <= 0.25}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Zoom out</TooltipContent>
        </Tooltip>

        <span className="text-xs text-muted-foreground w-10 text-center tabular-nums">
          {zoomPercent}%
        </span>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onZoomChange(Math.min(2, zoom + 0.1))}
              disabled={zoom >= 2}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Zoom in</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onFitToScreen}
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Fit to screen</TooltipContent>
        </Tooltip>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Drag mode toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Toggle
            pressed={isDragEnabled}
            onPressedChange={onDragEnabledChange}
            size="sm"
            className="h-8"
            aria-label="Toggle reorganize mode"
          >
            <GripVertical className="h-4 w-4 mr-1" />
            Reorganize
          </Toggle>
        </TooltipTrigger>
        <TooltipContent>
          {isDragEnabled
            ? "Drag employees to reassign their manager"
            : "Enable drag-to-reorganize mode"}
        </TooltipContent>
      </Tooltip>

      {/* Print */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onPrint}
          >
            <Printer className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Print org chart</TooltipContent>
      </Tooltip>
    </div>
  );
}
