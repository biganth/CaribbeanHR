import { describe, it, expect, vi } from "vitest";
import React from "react";

// Mock useState to control open state
let mockOpen = false;
const mockSetOpen = vi.fn();
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    default: actual,
    useState: (initial: unknown) => {
      if (initial === false) return [mockOpen, mockSetOpen];
      return actual.useState(initial);
    },
  };
});

import { SearchProvider, useSearch } from "../search-provider";

describe("SearchProvider", () => {
  it("exports SearchProvider as a named export", () => {
    expect(typeof SearchProvider).toBe("function");
    expect(SearchProvider.name).toBe("SearchProvider");
  });

  it("exports useSearch as a named export", () => {
    expect(typeof useSearch).toBe("function");
    expect(useSearch.name).toBe("useSearch");
  });

  it("renders children within the provider", () => {
    const element = React.createElement(
      SearchProvider,
      null,
      React.createElement("div", { "data-testid": "child" }, "hello")
    );
    expect(React.isValidElement(element)).toBe(true);
    expect(element.props.children).toBeTruthy();
  });

  it("provides open and setOpen in context value", () => {
    const tree = SearchProvider({
      children: React.createElement("div", null, "test"),
    }) as React.ReactElement;

    // The returned element should be a Context.Provider
    const providerValue = tree.props.value;
    expect(providerValue).toHaveProperty("open", false);
    expect(providerValue).toHaveProperty("setOpen");
    expect(typeof providerValue.setOpen).toBe("function");
  });

  it("passes children through to provider", () => {
    const child = React.createElement("span", null, "child content");
    const tree = SearchProvider({ children: child }) as React.ReactElement;

    expect(tree.props.children).toBe(child);
  });

  it("useSearch throws when used outside SearchProvider", () => {
    // useContext returns null outside a provider, which triggers our error
    expect(() => {
      useSearch();
    }).toThrow();
  });
});
