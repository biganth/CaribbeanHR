import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSignatureRequest } from "@/features/documents/actions/signatures";
import { getDocumentDownloadUrl } from "@/features/documents/actions/documents";
import { SigningPage } from "@/features/documents/components/signing-page";
import { createServerClient } from "@poultry-pro/auth";
import { db, profiles } from "@poultry-pro/db";
import { eq } from "drizzle-orm";

interface SignPageProps {
  params: Promise<{ id: string }>;
}

export default async function SignPage({ params }: SignPageProps) {
  const { id } = await params;

  // Get request details
  const result = await getSignatureRequest({ id });

  if (!result.success || !result.data) {
    notFound();
  }

  const request = result.data;

  // Get a signed URL for the document preview
  let documentUrl: string | null = null;
  const downloadResult = await getDocumentDownloadUrl({
    id: request.documentId,
  });
  if (downloadResult.success && downloadResult.data) {
    documentUrl = downloadResult.data.url;
  }

  // Get current user's employee ID to determine signing eligibility
  const cookieStore = await cookies();
  const supabase = createServerClient({
    get(name: string) {
      return cookieStore.get(name)?.value;
    },
    set() {},
    remove() {},
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let canSign = false;
  let recipientStatus: string | null = null;

  if (user) {
    const [profile] = await db
      .select({ employeeId: profiles.employeeId })
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profile?.employeeId) {
      const myRecipient = request.recipients.find(
        (r) => r.employeeId === profile.employeeId,
      );
      if (myRecipient) {
        recipientStatus = myRecipient.status;
        if (myRecipient.status === "pending") {
          const earlierPending = request.recipients.some(
            (r) =>
              r.status === "pending" &&
              r.signOrder < myRecipient.signOrder,
          );
          canSign = !earlierPending;
        }
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/documents/signatures/${id}`}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <span className="text-muted-foreground">
          Back to Request Details
        </span>
      </div>

      <SigningPage
        request={{
          id: request.id,
          title: request.title,
          message: request.message,
          status: request.status,
          documentId: request.documentId,
          documentTitle: request.documentTitle,
          documentFileName: request.documentFileName,
        }}
        documentUrl={documentUrl}
        canSign={canSign}
        recipientStatus={recipientStatus}
      />
    </div>
  );
}
