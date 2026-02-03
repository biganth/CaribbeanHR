"use client";

import { useRouter } from "next/navigation";
import { createBrowserClient } from "@poultry-pro/auth/src/client";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

interface AuthHeaderProps {
  displayName: string;
  avatarUrl?: string;
}

export function AuthHeader({ displayName, avatarUrl }: AuthHeaderProps) {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <header className="flex items-center justify-between border-b bg-background px-4 py-2">
      <div className="flex items-center gap-2">
        <span className="text-lg font-semibold">Poultry Pro</span>
      </div>

      <div className="flex items-center gap-3">
        {avatarUrl && (
          <img
            src={avatarUrl}
            alt={displayName}
            className="h-8 w-8 rounded-full"
            referrerPolicy="no-referrer"
          />
        )}
        <span className="text-sm text-muted-foreground">{displayName}</span>
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          <LogOut className="mr-1 h-4 w-4" />
          Logout
        </Button>
      </div>
    </header>
  );
}
