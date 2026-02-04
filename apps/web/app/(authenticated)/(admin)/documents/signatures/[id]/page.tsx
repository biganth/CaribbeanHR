import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSignatureRequest } from "@/features/documents/actions/signatures";
import { SignatureRequestDetail } from "@/features/documents/components/signature-request-detail";

interface SignatureDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SignatureDetailPage({
  params,
}: SignatureDetailPageProps) {
  const { id } = await params;

  const result = await getSignatureRequest({ id });

  if (!result.success || !result.data) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/documents/signatures">
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <span className="text-muted-foreground">Back to Signature Requests</span>
      </div>

      <SignatureRequestDetail request={result.data} />
    </div>
  );
}
