"use client";

import { useState, useCallback, useRef } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { OrgChartNodeCard } from "./org-chart-node";
import type { OrgChartNode } from "../types";

interface OrgChartTreeProps {
  nodes: OrgChartNode[];
  searchQuery: string;
  highlightedId: string | null;
  zoom: number;
  isDragEnabled: boolean;
  onDragDrop: (employeeId: string, newManagerId: string | null) => void;
}

export function OrgChartTree({
  nodes,
  searchQuery,
  highlightedId,
  zoom,
  isDragEnabled,
  onDragDrop,
}: OrgChartTreeProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  if (nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
        <h3 className="mt-4 text-lg font-semibold">No employees found</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          No reporting hierarchy exists yet.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="org-chart-container overflow-auto p-8"
      style={{ minHeight: "400px" }}
    >
      <div
        className="inline-flex flex-col items-center gap-0 min-w-max"
        style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
      >
        {nodes.map((node) => (
          <TreeBranch
            key={node.id}
            node={node}
            searchQuery={searchQuery}
            highlightedId={highlightedId}
            isDragEnabled={isDragEnabled}
            onDragDrop={onDragDrop}
            isRoot
          />
        ))}
      </div>
    </div>
  );
}

interface TreeBranchProps {
  node: OrgChartNode;
  searchQuery: string;
  highlightedId: string | null;
  isDragEnabled: boolean;
  onDragDrop: (employeeId: string, newManagerId: string | null) => void;
  isRoot?: boolean;
}

function TreeBranch({
  node,
  searchQuery,
  highlightedId,
  isDragEnabled,
  onDragDrop,
  isRoot = false,
}: TreeBranchProps) {
  const [isExpanded, setIsExpanded] = useState(node.depth < 2);
  const [isDragOver, setIsDragOver] = useState(false);
  const hasChildren = node.children.length > 0;

  const isHighlighted =
    highlightedId === node.id ||
    (searchQuery.length > 1 &&
      `${node.firstName} ${node.lastName} ${node.preferredName ?? ""}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase()));

  const handleDragStart = useCallback(
    (e: React.DragEvent, dragNode: OrgChartNode) => {
      e.dataTransfer.setData("text/plain", dragNode.id);
      e.dataTransfer.effectAllowed = "move";
    },
    [],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (isDragEnabled) {
        e.dataTransfer.dropEffect = "move";
        setIsDragOver(true);
      }
    },
    [isDragEnabled],
  );

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      if (!isDragEnabled) return;

      const employeeId = e.dataTransfer.getData("text/plain");
      if (employeeId && employeeId !== node.id) {
        onDragDrop(employeeId, node.id);
      }
    },
    [isDragEnabled, node.id, onDragDrop],
  );

  return (
    <div className="flex flex-col items-center">
      {/* Vertical connector from parent */}
      {!isRoot && (
        <div className="w-px h-6 bg-border" />
      )}

      {/* Node card with drop zone */}
      <div
        className={`relative ${isDragOver ? "ring-2 ring-primary ring-offset-2 rounded-lg" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <OrgChartNodeCard
          node={node}
          isHighlighted={isHighlighted}
          isDraggable={isDragEnabled}
          onDragStart={handleDragStart}
        />

        {/* Expand/collapse button */}
        {hasChildren && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-10 flex h-6 w-6 items-center justify-center rounded-full border bg-background shadow-sm hover:bg-muted transition-colors"
            aria-label={isExpanded ? "Collapse" : "Expand"}
          >
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Children */}
      {hasChildren && isExpanded && (
        <>
          {/* Vertical connector to children row */}
          <div className="w-px h-6 bg-border" />

          {/* Horizontal connector bar */}
          {node.children.length > 1 && (
            <div className="relative w-full flex justify-center">
              <div
                className="h-px bg-border absolute top-0"
                style={{
                  left: `${100 / (node.children.length * 2)}%`,
                  right: `${100 / (node.children.length * 2)}%`,
                }}
              />
            </div>
          )}

          {/* Child branches */}
          <div className="flex gap-6 items-start">
            {node.children.map((child) => (
              <TreeBranch
                key={child.id}
                node={child}
                searchQuery={searchQuery}
                highlightedId={highlightedId}
                isDragEnabled={isDragEnabled}
                onDragDrop={onDragDrop}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
