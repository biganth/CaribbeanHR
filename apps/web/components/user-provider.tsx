"use client";

import React, { createContext, useContext } from "react";

interface UserContextValue {
  displayName: string;
  avatarUrl?: string;
  email?: string;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({
  children,
  ...value
}: UserContextValue & { children: React.ReactNode }) {
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within a UserProvider");
  return ctx;
}
