"use client";

import { useState } from "react";
import {
  FileText,
  Heart,
  ClipboardList,
  GraduationCap,
  Wrench,
  Phone,
  MoreHorizontal,
  ExternalLink,
  Star,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABELS,
  resourceCategoryValues,
} from "../schemas/resources";

interface ResourceEntry {
  id: string;
  title: string;
  description: string | null;
  url: string | null;
  category: string;
  icon: string | null;
  isFeatured: boolean;
}

interface ResourcesGridProps {
  resources: ResourceEntry[];
}

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  policy: FileText,
  benefit: Heart,
  form: ClipboardList,
  training: GraduationCap,
  tool: Wrench,
  contact: Phone,
  other: MoreHorizontal,
};

const CATEGORY_COLORS: Record<string, string> = {
  policy: "bg-blue-100 text-blue-700",
  benefit: "bg-pink-100 text-pink-700",
  form: "bg-green-100 text-green-700",
  training: "bg-purple-100 text-purple-700",
  tool: "bg-orange-100 text-orange-700",
  contact: "bg-cyan-100 text-cyan-700",
  other: "bg-gray-100 text-gray-700",
};

function ResourceCard({ resource }: { resource: ResourceEntry }) {
  const IconComponent = CATEGORY_ICON_MAP[resource.category] ?? MoreHorizontal;

  return (
    <Card
      className={cn(
        "group relative transition-shadow hover:shadow-md",
        resource.isFeatured && "ring-2 ring-primary/20",
      )}
    >
      {resource.isFeatured && (
        <div className="absolute right-2 top-2">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
        </div>
      )}
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              CATEGORY_COLORS[resource.category] ?? "bg-gray-100 text-gray-700",
            )}
          >
            <IconComponent className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-medium leading-tight">{resource.title}</h3>
            {resource.description && (
              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                {resource.description}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Badge
            variant="secondary"
            className={cn(
              "text-xs",
              CATEGORY_COLORS[resource.category] ?? "bg-gray-100 text-gray-700",
            )}
          >
            {CATEGORY_LABELS[resource.category] ?? resource.category}
          </Badge>
          {resource.url && (
            <Button variant="ghost" size="sm" asChild>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="gap-1"
              >
                Open
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function ResourcesGrid({ resources }: ResourcesGridProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filtered =
    categoryFilter === "all"
      ? resources
      : resources.filter((r) => r.category === categoryFilter);

  const featured = filtered.filter((r) => r.isFeatured);
  const regular = filtered.filter((r) => !r.isFeatured);

  return (
    <div className="space-y-6">
      {/* Category filter */}
      <div className="flex items-center gap-2">
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {resourceCategoryValues.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          {filtered.length} resource{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          No resources found
          {categoryFilter !== "all" && " in this category"}.
        </div>
      )}

      {/* Featured resources */}
      {featured.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">
            Featured
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        </div>
      )}

      {/* Regular resources */}
      {regular.length > 0 && (
        <div>
          {featured.length > 0 && (
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">
              All Resources
            </h2>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {regular.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
