"use client";

import { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Building2,
  Users,
  Pencil,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DepartmentTreeNode } from "../actions/get-department-tree";

interface DepartmentTreeProps {
  nodes: DepartmentTreeNode[];
  onEdit: (node: DepartmentTreeNode) => void;
  onDelete: (node: DepartmentTreeNode) => void;
}

export function DepartmentTree({
  nodes,
  onEdit,
  onDelete,
}: DepartmentTreeProps) {
  if (nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
        <h3 className="mt-4 text-lg font-semibold">No departments found</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a department to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border p-4 space-y-1">
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

interface TreeNodeProps {
  node: DepartmentTreeNode;
  onEdit: (node: DepartmentTreeNode) => void;
  onDelete: (node: DepartmentTreeNode) => void;
}

function TreeNode({ node, onEdit, onDelete }: TreeNodeProps) {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div className="group flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50">
        {/* Expand/collapse toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex h-5 w-5 items-center justify-center rounded-sm hover:bg-muted"
          disabled={!hasChildren}
          aria-label={isOpen ? "Collapse" : "Expand"}
        >
          {hasChildren ? (
            isOpen ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )
          ) : (
            <span className="h-4 w-4" />
          )}
        </button>

        <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />

        {/* Department info */}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          <span className="font-medium truncate">{node.name}</span>
          <span className="font-mono text-xs text-muted-foreground">
            {node.code}
          </span>
          {!node.isActive && (
            <Badge variant="secondary" className="text-xs">
              Inactive
            </Badge>
          )}
        </div>

        {/* Employee count */}
        <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
          <Users className="h-3 w-3" />
          {node.employeeCount}
        </div>

        {/* Head name */}
        {node.headName && (
          <span className="text-xs text-muted-foreground shrink-0 max-w-[120px] truncate">
            {node.headName}
          </span>
        )}

        {/* Actions */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onEdit(node)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={() => onDelete(node)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Children */}
      {hasChildren && isOpen && (
        <div className="ml-6 border-l pl-2">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
