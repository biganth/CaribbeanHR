"use client";

import { useState, useCallback, useTransition, useRef } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useToast } from "@/components/ui/use-toast";
import { OrgChartToolbar } from "./org-chart-toolbar";
import { OrgChartTree } from "./org-chart-tree";
import { OrgChartMinimap } from "./org-chart-minimap";
import { ReassignDialog } from "./reassign-dialog";
import { updateReportsTo } from "../actions/update-reports-to";
import { getOrgChart } from "../actions/get-org-chart";
import type { OrgChartNode } from "../types";

interface FilterOption {
  id: string;
  name: string;
}

interface OrgChartViewProps {
  initialNodes: OrgChartNode[];
  departments: FilterOption[];
  divisions: FilterOption[];
}

/** Recursively find a node by ID in the tree */
function findNode(
  nodes: OrgChartNode[],
  id: string,
): OrgChartNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children, id);
    if (found) return found;
  }
  return null;
}

export function OrgChartView({
  initialNodes,
  departments,
  divisions,
}: OrgChartViewProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const printRef = useRef<HTMLDivElement>(null);

  // State
  const [nodes, setNodes] = useState<OrgChartNode[]>(initialNodes);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [divisionId, setDivisionId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.85);
  const [isDragEnabled, setIsDragEnabled] = useState(false);

  // Reassign dialog state
  const [reassignDialog, setReassignDialog] = useState<{
    open: boolean;
    employee: OrgChartNode | null;
    newManager: OrgChartNode | null;
  }>({ open: false, employee: null, newManager: null });

  // Refresh data with filters
  const refreshData = useCallback(
    (deptId: string | null, divId: string | null) => {
      startTransition(async () => {
        const result = await getOrgChart({
          departmentId: deptId,
          divisionId: divId,
        });
        if (result.success && result.data) {
          setNodes(result.data);
        }
      });
    },
    [],
  );

  // Handle department filter change
  const handleDepartmentChange = useCallback(
    (id: string | null) => {
      setDepartmentId(id);
      refreshData(id, divisionId);
    },
    [divisionId, refreshData],
  );

  // Handle division filter change
  const handleDivisionChange = useCallback(
    (id: string | null) => {
      setDivisionId(id);
      refreshData(departmentId, id);
    },
    [departmentId, refreshData],
  );

  // Handle drag-drop: show confirmation dialog
  const handleDragDrop = useCallback(
    (employeeId: string, newManagerId: string | null) => {
      const employee = findNode(nodes, employeeId);
      const newManager = newManagerId ? findNode(nodes, newManagerId) : null;

      if (!employee) return;
      if (newManagerId && !newManager) return;

      // Don't allow dropping on current manager
      if (employee.reportsTo === newManagerId) {
        toast({
          title: "No change needed",
          description: "This employee already reports to this manager.",
          variant: "default",
        });
        return;
      }

      setReassignDialog({
        open: true,
        employee,
        newManager,
      });
    },
    [nodes, toast],
  );

  // Confirm reassignment
  const handleConfirmReassign = useCallback(
    (reason: string | null) => {
      const { employee, newManager } = reassignDialog;
      if (!employee) return;

      startTransition(async () => {
        const result = await updateReportsTo({
          employeeId: employee.id,
          newReportsTo: newManager?.id ?? null,
          reason,
        });

        if (result.success) {
          toast({
            title: "Manager updated",
            description: `${employee.preferredName ?? employee.firstName} ${employee.lastName} now reports to ${newManager ? `${newManager.preferredName ?? newManager.firstName} ${newManager.lastName}` : "no one (top level)"}.`,
          });

          // Refresh the tree
          refreshData(departmentId, divisionId);
        } else {
          toast({
            title: "Update failed",
            description: result.error ?? "An unexpected error occurred.",
            variant: "destructive",
          });
        }

        setReassignDialog({ open: false, employee: null, newManager: null });
      });
    },
    [reassignDialog, departmentId, divisionId, refreshData, toast],
  );

  // Print
  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  // Fit to screen
  const handleFitToScreen = useCallback(() => {
    setZoom(0.85);
  }, []);

  // Handle search highlighting
  const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query);

      if (query.length > 1) {
        // Find the first matching node and highlight it
        const allNodes: OrgChartNode[] = [];
        function flatten(ns: OrgChartNode[]) {
          for (const n of ns) {
            allNodes.push(n);
            flatten(n.children);
          }
        }
        flatten(nodes);

        const match = allNodes.find(
          (n) =>
            `${n.firstName} ${n.lastName} ${n.preferredName ?? ""}`
              .toLowerCase()
              .includes(query.toLowerCase()),
        );
        setHighlightedId(match?.id ?? null);
      } else {
        setHighlightedId(null);
      }
    },
    [nodes],
  );

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <OrgChartToolbar
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          departmentId={departmentId}
          onDepartmentChange={handleDepartmentChange}
          departments={departments}
          divisionId={divisionId}
          onDivisionChange={handleDivisionChange}
          divisions={divisions}
          zoom={zoom}
          onZoomChange={setZoom}
          isDragEnabled={isDragEnabled}
          onDragEnabledChange={setIsDragEnabled}
          onPrint={handlePrint}
          onFitToScreen={handleFitToScreen}
        />

        <div ref={printRef} className="relative rounded-lg border bg-muted/30 print:border-none print:bg-white">
          <OrgChartTree
            nodes={nodes}
            searchQuery={searchQuery}
            highlightedId={highlightedId}
            zoom={zoom}
            isDragEnabled={isDragEnabled}
            onDragDrop={handleDragDrop}
          />

          <OrgChartMinimap
            nodes={nodes}
            highlightedId={highlightedId}
          />
        </div>

        {isDragEnabled && (
          <p className="text-xs text-muted-foreground text-center">
            Drag an employee card and drop it onto another employee to reassign
            their manager. Changes are recorded in employment history.
          </p>
        )}

        <ReassignDialog
          open={reassignDialog.open}
          onOpenChange={(open) =>
            setReassignDialog((prev) => ({ ...prev, open }))
          }
          employee={reassignDialog.employee}
          newManager={reassignDialog.newManager}
          onConfirm={handleConfirmReassign}
          isPending={isPending}
        />
      </div>
    </TooltipProvider>
  );
}
