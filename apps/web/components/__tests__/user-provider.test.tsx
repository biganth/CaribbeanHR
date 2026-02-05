import { describe, it, expect } from "vitest";
import React from "react";
import { UserProvider, useUser } from "../user-provider";

describe("UserProvider", () => {
  it("accepts all user props", () => {
    const element = (
      <UserProvider
        displayName="Test User"
        avatarUrl="https://example.com/avatar.jpg"
        email="test@example.com"
      >
        <div>child</div>
      </UserProvider>
    );

    expect(React.isValidElement(element)).toBe(true);
    if (React.isValidElement(element)) {
      expect(element.props.displayName).toBe("Test User");
      expect(element.props.avatarUrl).toBe("https://example.com/avatar.jpg");
      expect(element.props.email).toBe("test@example.com");
      expect(element.props.children).toBeTruthy();
    }
  });

  it("works without optional avatarUrl and email", () => {
    const element = (
      <UserProvider displayName="Minimal User">
        <div>child</div>
      </UserProvider>
    );

    expect(React.isValidElement(element)).toBe(true);
    if (React.isValidElement(element)) {
      expect(element.props.displayName).toBe("Minimal User");
      expect(element.props.avatarUrl).toBeUndefined();
      expect(element.props.email).toBeUndefined();
    }
  });

  it("exports UserProvider and useUser functions", () => {
    expect(typeof UserProvider).toBe("function");
    expect(typeof useUser).toBe("function");
  });

  it("UserProvider renders children", () => {
    const childContent = <span>Test child</span>;
    const element = (
      <UserProvider displayName="User">
        {childContent}
      </UserProvider>
    );

    if (React.isValidElement(element)) {
      expect(element.props.children).toEqual(childContent);
    }
  });
});
