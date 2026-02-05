import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock useSearch
let mockOpen = false;
const mockSetOpen = vi.fn();
vi.mock("../search-provider", () => ({
  useSearch: () => ({ open: mockOpen, setOpen: mockSetOpen }),
}));

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Capture the keydown handler registered via useEffect
let capturedEffectFn: (() => (() => void) | void) | null = null;

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    default: actual,
    useEffect: (fn: () => (() => void) | void) => {
      capturedEffectFn = fn;
    },
    useCallback: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
  };
});

// Mock command UI components
vi.mock("@/components/ui/command", () => ({
  CommandDialog: ({
    children,
    open,
    onOpenChange,
  }: {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "command-dialog", "data-open": open, onOpenChange },
      children
    ),
  CommandEmpty: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "command-empty" }, children),
  CommandGroup: ({
    children,
    heading,
  }: {
    children: React.ReactNode;
    heading: string;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "command-group", "data-heading": heading },
      children
    ),
  CommandInput: ({ placeholder }: { placeholder: string }) =>
    React.createElement("input", {
      "data-testid": "command-input",
      placeholder,
    }),
  CommandItem: ({
    children,
    onSelect,
    value,
  }: {
    children: React.ReactNode;
    onSelect?: () => void;
    value?: string;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "command-item", "data-value": value, onSelect },
      children
    ),
  CommandList: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-testid": "command-list" }, children),
  CommandSeparator: () =>
    React.createElement("hr", { "data-testid": "command-separator" }),
}));

import { CommandMenu } from "../command-menu";

describe("CommandMenu", () => {
  beforeEach(() => {
    mockOpen = false;
    mockSetOpen.mockClear();
    mockPush.mockClear();
    capturedEffectFn = null;
  });

  it("exports CommandMenu as a named export", () => {
    expect(typeof CommandMenu).toBe("function");
    expect(CommandMenu.name).toBe("CommandMenu");
  });

  it("renders as a valid React element", () => {
    const element = React.createElement(CommandMenu);
    expect(React.isValidElement(element)).toBe(true);
  });

  it("renders CommandDialog with open state from useSearch", () => {
    mockOpen = true;
    const tree = CommandMenu({}) as React.ReactElement;
    // The tree is a CommandDialog element; props include 'open' from the source
    expect(tree.props.open).toBe(true);
  });

  it("renders search input with placeholder", () => {
    const tree = CommandMenu({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Type a command or search...");
  });

  it("renders 'No results found' empty state", () => {
    const tree = CommandMenu({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("No results found.");
  });

  it("renders navigation groups when navGroups are provided", () => {
    const navGroups = [
      {
        title: "Main",
        items: [
          { title: "Dashboard", url: "/dashboard" },
          { title: "Employees", url: "/employees" },
        ],
      },
    ];
    const tree = CommandMenu({ navGroups }) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Main");
    expect(treeStr).toContain("Dashboard");
    expect(treeStr).toContain("Employees");
  });

  it("renders theme options when onThemeChange is provided", () => {
    const onThemeChange = vi.fn();
    const tree = CommandMenu({ onThemeChange }) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Theme");
    expect(treeStr).toContain("Light");
    expect(treeStr).toContain("Dark");
    expect(treeStr).toContain("System");
  });

  it("does not render theme options when onThemeChange is not provided", () => {
    const tree = CommandMenu({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).not.toContain("Theme");
    expect(treeStr).not.toContain("Light");
  });

  it("registers a useEffect for keyboard shortcut", () => {
    CommandMenu({});
    expect(capturedEffectFn).toBeTruthy();
    expect(typeof capturedEffectFn).toBe("function");
  });

  it("effect registers keydown handler that responds to Cmd+K", () => {
    mockOpen = false;
    CommandMenu({});
    expect(capturedEffectFn).toBeTruthy();

    // Execute the effect with a mock document
    const addedListeners: Array<{ type: string; handler: EventListener }> = [];
    const mockDocument = {
      addEventListener: (type: string, handler: EventListener) => {
        addedListeners.push({ type, handler });
      },
      removeEventListener: vi.fn(),
    };
    const origDoc = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      value: mockDocument,
      writable: true,
      configurable: true,
    });

    capturedEffectFn!();

    Object.defineProperty(globalThis, "document", {
      value: origDoc,
      writable: true,
      configurable: true,
    });

    expect(addedListeners).toHaveLength(1);
    expect(addedListeners[0].type).toBe("keydown");

    // Simulate Cmd+K
    const event = {
      key: "k",
      metaKey: true,
      ctrlKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;

    addedListeners[0].handler(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(mockSetOpen).toHaveBeenCalledWith(true);
  });

  it("effect keydown handler responds to Ctrl+K", () => {
    mockOpen = false;
    CommandMenu({});

    const addedListeners: Array<{ type: string; handler: EventListener }> = [];
    const mockDocument = {
      addEventListener: (type: string, handler: EventListener) => {
        addedListeners.push({ type, handler });
      },
      removeEventListener: vi.fn(),
    };
    const origDoc = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      value: mockDocument,
      writable: true,
      configurable: true,
    });

    capturedEffectFn!();

    Object.defineProperty(globalThis, "document", {
      value: origDoc,
      writable: true,
      configurable: true,
    });

    const event = {
      key: "k",
      metaKey: false,
      ctrlKey: true,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;

    addedListeners[0].handler(event);
    expect(mockSetOpen).toHaveBeenCalledWith(true);
  });

  it("effect keydown handler ignores plain K", () => {
    CommandMenu({});

    const addedListeners: Array<{ type: string; handler: EventListener }> = [];
    const mockDocument = {
      addEventListener: (type: string, handler: EventListener) => {
        addedListeners.push({ type, handler });
      },
      removeEventListener: vi.fn(),
    };
    const origDoc = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      value: mockDocument,
      writable: true,
      configurable: true,
    });

    capturedEffectFn!();

    Object.defineProperty(globalThis, "document", {
      value: origDoc,
      writable: true,
      configurable: true,
    });

    const event = {
      key: "k",
      metaKey: false,
      ctrlKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;

    addedListeners[0].handler(event);
    expect(mockSetOpen).not.toHaveBeenCalled();
  });

  it("renders separator between nav groups and theme when both present", () => {
    const navGroups = [
      { title: "Nav", items: [{ title: "Home", url: "/" }] },
    ];
    const tree = CommandMenu({
      navGroups,
      onThemeChange: vi.fn(),
    }) as React.ReactElement;
    // The tree has CommandDialog > [CommandInput, CommandList]
    // CommandList children: [CommandEmpty, [NavGroups...], Fragment(separator+theme)]
    const commandList = tree.props.children[1];
    const listChildren = commandList.props.children;
    // Last child is the Fragment with [CommandSeparator, CommandGroup(Theme)]
    const themeFragment = listChildren[2];
    const fragmentChildren = themeFragment.props.children;
    // First child of fragment is CommandSeparator, second is CommandGroup(Theme)
    expect(fragmentChildren).toHaveLength(2);
    // Verify the theme group heading
    expect(fragmentChildren[1].props.heading).toBe("Theme");
  });
});
