"use client";

import { useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { CategoryTreeNode } from "../actions/document-categories";

interface CategorySidebarProps {
  categories: CategoryTreeNode[];
}

function CategoryTreeItem({
  node,
  selectedCategoryId,
  onSelect,
  depth,
}: {
  node: CategoryTreeNode;
  selectedCategoryId: string | null;
  onSelect: (id: string | null) => void;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;
  const isSelected = selectedCategoryId === node.id;

  return (
    <div>
      <button
        className={cn(
          "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent",
          isSelected && "bg-accent font-medium",
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => onSelect(isSelected ? null : node.id)}
      >
        {hasChildren ? (
          <button
            className="shrink-0 rounded p-0.5 hover:bg-accent-foreground/10"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
          >
            <ChevronRight
              className={cn(
                "h-3.5 w-3.5 transition-transform",
                expanded && "rotate-90",
              )}
            />
          </button>
        ) : (
          <span className="w-[18px]" />
        )}
        {isSelected ? (
          <FolderOpen className="h-4 w-4 shrink-0 text-primary" />
        ) : (
          <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
        <span className="truncate">{node.name}</span>
        <span className="ml-auto text-xs text-muted-foreground">
          {node.documentCount}
        </span>
      </button>
      {hasChildren && expanded && (
        <div>
          {node.children.map((child) => (
            <CategoryTreeItem
              key={child.id}
              node={child}
              selectedCategoryId={selectedCategoryId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CategorySidebar({ categories }: CategorySidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const selectedCategoryId = searchParams.get("categoryId") ?? null;

  const handleSelect = useCallback(
    (id: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (id) {
        params.set("categoryId", id);
      } else {
        params.delete("categoryId");
      }
      params.delete("offset");
      startTransition(() => {
        router.push(`/documents?${params.toString()}`);
      });
    },
    [router, searchParams],
  );

  if (categories.length === 0) {
    return null;
  }

  return (
    <div className="w-56 shrink-0">
      <div className="sticky top-4 rounded-md border p-2">
        <div className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Categories
        </div>
        <button
          className={cn(
            "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent",
            !selectedCategoryId && "bg-accent font-medium",
          )}
          onClick={() => handleSelect(null)}
        >
          <span className="w-[18px]" />
          <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span>All Documents</span>
        </button>
        {categories.map((cat) => (
          <CategoryTreeItem
            key={cat.id}
            node={cat}
            selectedCategoryId={selectedCategoryId}
            onSelect={handleSelect}
            depth={0}
          />
        ))}
      </div>
    </div>
  );
}
