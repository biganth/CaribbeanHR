"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Mail,
  Phone,
  MapPin,
  Building2,
  Cake,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  User,
  Briefcase,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DirectoryEntry {
  id: string;
  firstName: string;
  lastName: string;
  preferredName: string | null;
  profilePhotoUrl: string | null;
  workEmail: string;
  workPhone: string | null;
  departmentName: string | null;
  locationName: string | null;
  jobTitle: string | null;
  managerName: string | null;
  mobilePhone: string | null;
  personalEmail: string | null;
  personalPhone: string | null;
  birthdayDisplay: string | null;
  anniversaryDisplay: string | null;
}

interface Pagination {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

interface EmployeeDirectoryProps {
  entries: DirectoryEntry[];
  pagination: Pagination;
  departments: { id: string; name: string }[];
  locations: { id: string; name: string }[];
  currentSearch?: string;
  currentDepartmentId?: string;
  currentLocationId?: string;
  currentPage: number;
}

export function EmployeeDirectory({
  entries,
  pagination,
  departments,
  locations,
  currentSearch,
  currentDepartmentId,
  currentLocationId,
  currentPage,
}: EmployeeDirectoryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState(currentSearch ?? "");

  const totalPages = Math.ceil(pagination.total / pagination.limit);

  function updateParams(updates: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    // Reset to page 1 when filters change (except page changes themselves)
    if (!("page" in updates)) {
      params.delete("page");
    }
    startTransition(() => {
      router.push(`/portal/directory?${params.toString()}`);
    });
  }

  function handleSearch() {
    updateParams({ search: searchValue || undefined });
  }

  function getInitials(firstName: string, lastName: string): string {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }

  function getDisplayName(entry: DirectoryEntry): string {
    if (entry.preferredName) {
      return `${entry.preferredName} ${entry.lastName}`;
    }
    return `${entry.firstName} ${entry.lastName}`;
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or job title..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-9"
          />
        </div>
        <Select
          value={currentDepartmentId ?? "all"}
          onValueChange={(v) =>
            updateParams({ departmentId: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="All Departments" />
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
        <Select
          value={currentLocationId ?? "all"}
          onValueChange={(v) =>
            updateParams({ locationId: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="All Locations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Locations</SelectItem>
            {locations.map((l) => (
              <SelectItem key={l.id} value={l.id}>
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          onClick={handleSearch}
          variant="secondary"
          disabled={isPending}
        >
          Search
        </Button>
      </div>

      {/* Results count */}
      <p className="text-sm text-muted-foreground">
        {pagination.total === 0
          ? "No employees found"
          : `Showing ${pagination.offset + 1}–${Math.min(pagination.offset + pagination.limit, pagination.total)} of ${pagination.total} employees`}
      </p>

      {/* Card grid */}
      <div
        className={cn(
          "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
          isPending && "opacity-60",
        )}
      >
        {entries.map((entry) => {
          const isExpanded = expandedId === entry.id;
          return (
            <Card
              key={entry.id}
              className={cn(
                "cursor-pointer transition-shadow hover:shadow-md",
                isExpanded && "ring-2 ring-primary",
              )}
              onClick={() => setExpandedId(isExpanded ? null : entry.id)}
            >
              <CardContent className="p-4">
                {/* Basic info — always visible */}
                <div className="flex items-start gap-3">
                  <Avatar className="h-12 w-12">
                    {entry.profilePhotoUrl && (
                      <AvatarImage
                        src={entry.profilePhotoUrl}
                        alt={getDisplayName(entry)}
                      />
                    )}
                    <AvatarFallback className="bg-primary/10 text-primary font-medium">
                      {getInitials(entry.firstName, entry.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">
                      {getDisplayName(entry)}
                    </p>
                    {entry.jobTitle && (
                      <p className="text-sm text-muted-foreground truncate">
                        {entry.jobTitle}
                      </p>
                    )}
                    {entry.departmentName && (
                      <Badge variant="secondary" className="mt-1 text-xs">
                        {entry.departmentName}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Work contact — always visible */}
                <div className="mt-3 space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <a
                      href={`mailto:${entry.workEmail}`}
                      className="truncate hover:text-foreground hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {entry.workEmail}
                    </a>
                  </div>
                  {entry.workPhone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <a
                        href={`tel:${entry.workPhone}`}
                        className="hover:text-foreground hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {entry.workPhone}
                      </a>
                    </div>
                  )}
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="mt-4 space-y-2 border-t pt-3">
                    {entry.locationName && (
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>{entry.locationName}</span>
                      </div>
                    )}
                    {entry.managerName && (
                      <div className="flex items-center gap-2 text-sm">
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>
                          Reports to{" "}
                          <span className="font-medium">
                            {entry.managerName}
                          </span>
                        </span>
                      </div>
                    )}
                    {entry.mobilePhone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <a
                          href={`tel:${entry.mobilePhone}`}
                          className="hover:text-foreground hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {entry.mobilePhone} (mobile)
                        </a>
                      </div>
                    )}
                    {entry.personalEmail && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <a
                          href={`mailto:${entry.personalEmail}`}
                          className="truncate hover:text-foreground hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {entry.personalEmail} (personal)
                        </a>
                      </div>
                    )}
                    {entry.personalPhone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <a
                          href={`tel:${entry.personalPhone}`}
                          className="hover:text-foreground hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {entry.personalPhone} (personal)
                        </a>
                      </div>
                    )}
                    {entry.birthdayDisplay && (
                      <div className="flex items-center gap-2 text-sm">
                        <Cake className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>{entry.birthdayDisplay}</span>
                      </div>
                    )}
                    {entry.anniversaryDisplay && (
                      <div className="flex items-center gap-2 text-sm">
                        <CalendarHeart className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>
                          Work anniversary: {entry.anniversaryDisplay}
                        </span>
                      </div>
                    )}
                    {!entry.mobilePhone &&
                      !entry.personalEmail &&
                      !entry.personalPhone &&
                      !entry.birthdayDisplay &&
                      !entry.anniversaryDisplay &&
                      !entry.locationName &&
                      !entry.managerName && (
                        <p className="text-sm text-muted-foreground italic">
                          No additional details available
                        </p>
                      )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty state */}
      {entries.length === 0 && !isPending && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <User className="h-12 w-12 text-muted-foreground/50" />
          <p className="mt-4 text-lg font-medium">No employees found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try adjusting your search or filters
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || isPending}
              onClick={() =>
                updateParams({ page: String(currentPage - 1) })
              }
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasMore || isPending}
              onClick={() =>
                updateParams({ page: String(currentPage + 1) })
              }
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
