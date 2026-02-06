import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";

// Track useEffect and useState calls
let effectCallbacks: Array<() => void | (() => void)> = [];
let stateValues: Map<number, unknown> = new Map();
let stateSetters: Map<number, (v: unknown) => void> = new Map();
let stateIndex = 0;

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    default: actual,
    useState: (initial: unknown) => {
      const idx = stateIndex++;
      if (!stateValues.has(idx)) {
        stateValues.set(idx, initial);
      }
      const setter = (v: unknown) => {
        stateValues.set(idx, v);
      };
      stateSetters.set(idx, setter);
      return [stateValues.get(idx), setter];
    },
    useEffect: (cb: () => void | (() => void)) => {
      effectCallbacks.push(cb);
    },
  };
});

// Mock SidebarTrigger
const MockSidebarTrigger = (props: Record<string, unknown>) =>
  React.createElement("button", { "data-testid": "sidebar-trigger", ...props });
vi.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: MockSidebarTrigger,
}));

// Mock Separator
const MockSeparator = (props: Record<string, unknown>) =>
  React.createElement("hr", { "data-testid": "separator", ...props });
vi.mock("@/components/ui/separator", () => ({
  Separator: MockSeparator,
}));

// Mock cn to just concatenate truthy class names
vi.mock("@/lib/utils", () => ({
  cn: (...args: unknown[]) =>
    args
      .flat()
      .filter(Boolean)
      .join(" "),
}));

describe("Header", () => {
  beforeEach(() => {
    effectCallbacks = [];
    stateValues = new Map();
    stateSetters = new Map();
    stateIndex = 0;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function getHeader() {
    const mod = await import("../header");
    return mod.Header;
  }

  it("renders with SidebarTrigger, Separator, and children", async () => {
    const Header = await getHeader();
    const child = React.createElement("span", { key: "child" }, "Page Title");

    stateIndex = 0;
    const result = (Header as Function)({ fixed: true, children: child });

    // result should be a <header> element
    expect(result.type).toBe("header");

    // Check header className contains expected classes
    const headerClass: string = result.props.className;
    expect(headerClass).toContain("flex");
    expect(headerClass).toContain("h-16");
    expect(headerClass).toContain("shrink-0");
    expect(headerClass).toContain("peer/header");
    expect(headerClass).toContain("sticky");
    expect(headerClass).toContain("top-0");

    // Check inner div
    const innerDiv = result.props.children;
    expect(innerDiv.type).toBe("div");

    // Check children of inner div: SidebarTrigger, Separator, child
    const innerChildren = innerDiv.props.children;
    expect(innerChildren).toHaveLength(3);

    // SidebarTrigger
    expect(innerChildren[0].type).toBe(MockSidebarTrigger);
    expect(innerChildren[0].props.variant).toBe("outline");
    expect(innerChildren[0].props.className).toContain("max-md:scale-125");

    // Separator
    expect(innerChildren[1].type).toBe(MockSeparator);
    expect(innerChildren[1].props.orientation).toBe("vertical");

    // Children
    expect(innerChildren[2]).toBe(child);
  });

  it("does not apply sticky classes when fixed is false", async () => {
    const Header = await getHeader();

    stateIndex = 0;
    const result = (Header as Function)({ fixed: false, children: null });

    const headerClass: string = result.props.className;
    expect(headerClass).toContain("flex");
    expect(headerClass).toContain("h-16");
    expect(headerClass).not.toContain("sticky");
    expect(headerClass).not.toContain("peer/header");
  });

  it("applies shadow class when scrolled past threshold with fixed", async () => {
    const Header = await getHeader();

    // Set offset > 10 by pre-setting state value
    stateValues.set(0, 15);
    stateIndex = 0;

    const result = (Header as Function)({ fixed: true, children: null });

    const headerClass: string = result.props.className;
    expect(headerClass).toContain("shadow");
    expect(headerClass).not.toContain("shadow-none");
  });

  it("does not apply shadow classes when scrolled past threshold without fixed", async () => {
    const Header = await getHeader();

    stateValues.set(0, 15);
    stateIndex = 0;

    const result = (Header as Function)({ fixed: false, children: null });

    const headerClass: string = result.props.className;
    expect(headerClass).not.toContain("backdrop-blur");
  });

  it("registers scroll listener in useEffect", async () => {
    const Header = await getHeader();

    stateIndex = 0;
    effectCallbacks = [];
    (Header as Function)({ fixed: true, children: null });

    // useEffect should have been called once
    expect(effectCallbacks).toHaveLength(1);

    // Create a mock document.body for the effect
    const listeners: Record<string, Function> = {};
    const mockBody = {
      addEventListener: vi.fn((event: string, handler: Function) => {
        listeners[event] = handler;
      }),
      removeEventListener: vi.fn(),
      scrollTop: 0,
    };

    // Temporarily set global document
    const originalDocument = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      value: { body: mockBody },
      writable: true,
      configurable: true,
    });

    const cleanup = effectCallbacks[0]();

    expect(mockBody.addEventListener).toHaveBeenCalledWith(
      "scroll",
      expect.any(Function),
      { passive: true }
    );

    // Execute cleanup
    if (typeof cleanup === "function") {
      cleanup();
      expect(mockBody.removeEventListener).toHaveBeenCalledWith(
        "scroll",
        expect.any(Function)
      );
    }

    // Restore document
    Object.defineProperty(globalThis, "document", {
      value: originalDocument,
      writable: true,
      configurable: true,
    });
  });

  it("passes additional className and props to header element", async () => {
    const Header = await getHeader();

    stateIndex = 0;
    const result = (Header as Function)({
      fixed: true,
      className: "custom-class",
      "data-testid": "my-header",
      children: null,
    });

    expect(result.props.className).toContain("custom-class");
    expect(result.props["data-testid"]).toBe("my-header");
  });
});
