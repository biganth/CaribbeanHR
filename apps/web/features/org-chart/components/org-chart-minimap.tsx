"use client";

import { useMemo } from "react";
import type { OrgChartNode } from "../types";

interface OrgChartMinimapProps {
  nodes: OrgChartNode[];
  highlightedId: string | null;
}

/** Flattens the tree to get all nodes with depth info */
function flattenTree(nodes: OrgChartNode[]): OrgChartNode[] {
  const result: OrgChartNode[] = [];
  function walk(node: OrgChartNode) {
    result.push(node);
    for (const child of node.children) {
      walk(child);
    }
  }
  for (const root of nodes) {
    walk(root);
  }
  return result;
}

export function OrgChartMinimap({
  nodes,
  highlightedId,
}: OrgChartMinimapProps) {
  const allNodes = useMemo(() => flattenTree(nodes), [nodes]);

  if (allNodes.length === 0) return null;

  const maxDepth = Math.max(...allNodes.map((n) => n.depth));

  // Count nodes at each depth level
  const depthCounts = new Map<number, number>();
  for (const node of allNodes) {
    depthCounts.set(node.depth, (depthCounts.get(node.depth) ?? 0) + 1);
  }

  const maxWidth = Math.max(...depthCounts.values());

  // Assign positions: each node gets an x based on its order within its depth
  const depthIndex = new Map<number, number>();
  const positions = new Map<string, { x: number; y: number }>();

  for (const node of allNodes) {
    const depth = node.depth;
    const idx = depthIndex.get(depth) ?? 0;
    depthIndex.set(depth, idx + 1);

    const count = depthCounts.get(depth) ?? 1;
    const x = ((idx + 0.5) / count) * 100;
    const y = ((depth + 0.5) / (maxDepth + 1)) * 100;
    positions.set(node.id, { x, y });
  }

  return (
    <div className="absolute bottom-4 right-4 w-48 h-32 rounded-lg border bg-card/80 backdrop-blur-sm p-2 shadow-md">
      <p className="text-[9px] text-muted-foreground mb-1 font-medium">
        {allNodes.length} employees, {maxDepth + 1} levels
      </p>
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Draw connections */}
        {allNodes.map((node) => {
          if (!node.reportsTo) return null;
          const from = positions.get(node.reportsTo);
          const to = positions.get(node.id);
          if (!from || !to) return null;

          return (
            <line
              key={`line-${node.id}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="currentColor"
              strokeWidth="0.5"
              className="text-border"
            />
          );
        })}

        {/* Draw nodes */}
        {allNodes.map((node) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          const isHl = node.id === highlightedId;

          return (
            <circle
              key={node.id}
              cx={pos.x}
              cy={pos.y}
              r={isHl ? 2.5 : 1.5}
              className={
                isHl
                  ? "fill-primary"
                  : node.employmentStatus !== "active"
                    ? "fill-muted-foreground/50"
                    : "fill-foreground/70"
              }
            />
          );
        })}
      </svg>
    </div>
  );
}
