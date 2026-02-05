"use client";

import React from "react";
import { Search as SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSearch } from "./search-provider";

export function Search() {
  const { setOpen } = useSearch();

  return (
    <Button
      variant="outline"
      className="relative h-9 justify-start rounded-md text-sm text-muted-foreground sm:w-40 lg:w-52 xl:w-64"
      onClick={() => setOpen(true)}
    >
      <SearchIcon className="mr-2 h-4 w-4" />
      <span className="hidden sm:inline-flex">Search...</span>
      <kbd className="pointer-events-none absolute right-1.5 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
        <span className="text-xs">⌘</span>K
      </kbd>
    </Button>
  );
}
