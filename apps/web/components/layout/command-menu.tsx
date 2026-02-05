"use client";

import React, { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useSearch } from "./search-provider";

export interface NavItem {
  title: string;
  url: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

interface CommandMenuProps {
  navGroups?: NavGroup[];
  onThemeChange?: (theme: string) => void;
}

export function CommandMenu({ navGroups = [], onThemeChange }: CommandMenuProps) {
  const { open, setOpen } = useSearch();
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, setOpen]);

  const runCommand = useCallback(
    (command: () => void) => {
      setOpen(false);
      command();
    },
    [setOpen]
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {navGroups.map((group) => (
          <CommandGroup key={group.title} heading={group.title}>
            {group.items.map((item) => (
              <CommandItem
                key={item.url}
                value={item.title}
                onSelect={() => runCommand(() => router.push(item.url))}
              >
                {item.icon && <item.icon className="mr-2 h-4 w-4" />}
                {item.title}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        {onThemeChange && (
          <>
            {navGroups.length > 0 && <CommandSeparator />}
            <CommandGroup heading="Theme">
              <CommandItem
                onSelect={() => runCommand(() => onThemeChange("light"))}
              >
                Light
              </CommandItem>
              <CommandItem
                onSelect={() => runCommand(() => onThemeChange("dark"))}
              >
                Dark
              </CommandItem>
              <CommandItem
                onSelect={() => runCommand(() => onThemeChange("system"))}
              >
                System
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
