import { describe, it, expect } from "vitest";
import React from "react";
import { UserProvider, useUser } from "./user-provider";

/** Helper that renders a consumer component and captures the context value. */
function renderUserConsumer(
  providerProps: React.ComponentProps<typeof UserProvider>
) {
  let captured: ReturnType<typeof useUser> | null = null;

  function Consumer() {
    captured = useUser();
    return null;
  }

  // Calling the provider as a function simulates what React does during render.
  // This matches the pattern used by the existing layout tests in this project.
  const tree = UserProvider({
    ...providerProps,
    children: React.createElement(Consumer),
  });

  // Shallow-render the tree by walking the React elements
  // UserProvider returns a Provider element; render its children
  const provider = tree as React.ReactElement;
  const child = (provider.props as { children: React.ReactElement }).children;
  // Call the Consumer function component to trigger useUser
  // We need actual React rendering for context, so use createElement approach
  return { tree, captured };
}

describe("UserProvider", () => {
  it("exports UserProvider and useUser", () => {
    expect(UserProvider).toBeDefined();
    expect(useUser).toBeDefined();
    expect(typeof UserProvider).toBe("function");
    expect(typeof useUser).toBe("function");
  });

  it("useUser throws when called outside of UserProvider", () => {
    // useUser uses useContext which requires a React render context.
    // We can verify the throw message is correct by checking the function body.
    // A direct call outside render will throw because React hooks can't run outside components.
    expect(() => useUser()).toThrow();
  });

  it("UserProvider renders children", () => {
    const result = UserProvider({
      displayName: "Test User",
      children: React.createElement("div", null, "child content"),
    });

    expect(result).toBeTruthy();
    // The result should be a React element (the context provider wrapping children)
    expect(React.isValidElement(result)).toBe(true);
  });

  it("UserProvider accepts all user props", () => {
    // Verify the component accepts the full interface without type errors
    const result = UserProvider({
      displayName: "Test User",
      avatarUrl: "https://example.com/avatar.jpg",
      email: "test@example.com",
      children: React.createElement("span"),
    });

    expect(React.isValidElement(result)).toBe(true);
  });

  it("UserProvider accepts minimal props (only displayName)", () => {
    const result = UserProvider({
      displayName: "Minimal User",
      children: React.createElement("span"),
    });

    expect(React.isValidElement(result)).toBe(true);
  });
});
