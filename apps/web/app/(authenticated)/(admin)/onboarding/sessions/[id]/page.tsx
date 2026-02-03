import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSession } from "@/features/onboarding/actions/get-session";
import { SessionDetail } from "@/features/onboarding/components/session-detail";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SessionDetailPage({ params }: PageProps) {
  const { id } = await params;
  const result = await getSession({ id });

  if (!result.success || !result.data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" asChild>
          <Link href="/onboarding">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Sessions
          </Link>
        </Button>
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {result.error || "Session not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" asChild>
        <Link href="/onboarding">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Sessions
        </Link>
      </Button>
      <SessionDetail session={result.data} />
    </div>
  );
}
