import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock useSearch
const mockSetOpen = vi.fn();
vi.mock("../search-provider", () => ({
  useSearch: () => ({ open: false, setOpen: mockSetOpen }),
}));

// Mock lucide-react
vi.mock("lucide-react", () => ({
  Search: ({ className }: { className?: string }) =>
    React.createElement("span", { className, "data-testid": "search-icon" }, "SearchIcon"),
}));

// Mock button
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    ...props
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    [key: string]: unknown;
  }) => React.createElement("button", { onClick, ...props }, children),
}));

import { Search } from "../search";

describe("Search", () => {
  beforeEach(() => {
    mockSetOpen.mockClear();
  });

  it("exports Search as a named export", () => {
    expect(typeof Search).toBe("function");
    expect(Search.name).toBe("Search");
  });

  it("renders as a valid React element", () => {
    const element = React.createElement(Search);
    expect(React.isValidElement(element)).toBe(true);
  });

  it("renders a button with search icon and placeholder text", () => {
    const tree = Search({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("Search...");
  });

  it("includes keyboard shortcut hint", () => {
    const tree = Search({}) as React.ReactElement;
    const treeStr = JSON.stringify(tree);
    expect(treeStr).toContain("⌘");
    expect(treeStr).toContain("K");
  });

  it("calls setOpen(true) when button is clicked", () => {
    const tree = Search({}) as React.ReactElement;
    // The tree is a Button with onClick
    const onClick = tree.props.onClick;
    expect(typeof onClick).toBe("function");
    onClick();
    expect(mockSetOpen).toHaveBeenCalledWith(true);
  });

  it("renders with outline variant", () => {
    const tree = Search({}) as React.ReactElement;
    expect(tree.props.variant).toBe("outline");
  });
});
